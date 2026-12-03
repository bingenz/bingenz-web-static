ALTER TABLE order_items ADD COLUMN quantity INTEGER NOT NULL DEFAULT 1 CHECK(quantity BETWEEN 1 AND 200);
CREATE INDEX simulation_checkout_orders ON orders(checkout_hash,kind,status,created_at);

DROP TRIGGER validate_order;
CREATE TRIGGER validate_order BEFORE INSERT ON orders WHEN NEW.kind='simulation' BEGIN
 SELECT CASE WHEN json_type(NEW.cart_json) IS NOT 'array' OR json_array_length(NEW.cart_json) NOT BETWEEN 1 AND 200
 THEN RAISE(ABORT,'invalid_cart') END;
 SELECT CASE WHEN (
  SELECT count(*) FROM json_each(NEW.cart_json) j
  JOIN products p ON p.id=j.value AND p.active=1 AND p.archived=0 AND p.current_version_id IS NOT NULL
  WHERE j.type='text'
 )!=json_array_length(NEW.cart_json) THEN RAISE(ABORT,'inactive_product') END;
 SELECT CASE WHEN NEW.total_vnd!=(SELECT sum(p.price_vnd) FROM json_each(NEW.cart_json) j JOIN products p ON p.id=j.value)
 THEN RAISE(ABORT,'invalid_total') END;
 SELECT CASE WHEN (SELECT count(*) FROM orders WHERE gmail_key=NEW.gmail_key AND status='pending' AND expires_at>NEW.created_at)>=3
 THEN RAISE(ABORT,'pending_limit') END;
END;

DROP TRIGGER snapshot_order;
CREATE TRIGGER snapshot_order AFTER INSERT ON orders WHEN NEW.kind='simulation' BEGIN
 INSERT INTO order_items(id,order_id,product_id,version_id,title,price_vnd,duration_seconds,activation_days,quantity)
 SELECT lower(hex(randomblob(16))),NEW.id,p.id,p.current_version_id,p.title,p.price_vnd,p.duration_seconds,
 coalesce(p.activation_days,CAST((SELECT value FROM settings WHERE key='activation_days') AS INTEGER)),cart.quantity
 FROM products p JOIN (SELECT value,count(*) quantity FROM json_each(NEW.cart_json) GROUP BY value) cart ON cart.value=p.id;
END;

DROP TRIGGER fulfill_order;
CREATE TABLE entitlement_units (
 id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id),
 order_item_id TEXT NOT NULL REFERENCES order_items(id), unit INTEGER NOT NULL DEFAULT 1 CHECK(unit BETWEEN 1 AND 200),
 status TEXT NOT NULL DEFAULT 'not_started' CHECK(status IN ('not_started','active','expired','activation_expired','revoked')),
 activation_deadline TEXT NOT NULL, started_at TEXT, expires_at TEXT,
 CHECK((started_at IS NULL AND expires_at IS NULL) OR (started_at IS NOT NULL AND expires_at>started_at)),
 UNIQUE(order_item_id,unit)
);
INSERT INTO entitlement_units(id,order_id,order_item_id,status,activation_deadline,started_at,expires_at)
 SELECT id,order_id,order_item_id,status,activation_deadline,started_at,expires_at FROM entitlements;
DROP TABLE entitlements;
ALTER TABLE entitlement_units RENAME TO entitlements;
CREATE INDEX entitlement_order ON entitlements(order_id);

CREATE TRIGGER fulfill_order AFTER UPDATE OF status ON orders
 WHEN NEW.kind='simulation' AND NEW.status='paid' AND OLD.status='pending' BEGIN
 INSERT INTO entitlements(id,order_id,order_item_id,unit,activation_deadline)
 WITH RECURSIVE units(item_id,unit,quantity,activation_days) AS (
  SELECT id,1,quantity,activation_days FROM order_items WHERE order_id=NEW.id
  UNION ALL SELECT item_id,unit+1,quantity,activation_days FROM units WHERE unit<quantity
 )
 SELECT lower(hex(randomblob(16))),NEW.id,item_id,unit,
 strftime('%Y-%m-%dT%H:%M:%fZ',NEW.paid_at,'+'||activation_days||' days') FROM units;
END;
