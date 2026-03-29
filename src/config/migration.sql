DROP TABLE ai_schema_context;

CREATE TABLE ai_schema_context (
    id SERIAL PRIMARY KEY,
    table_name TEXT,
    description TEXT,
    columns JSONB,        -- column-level meaning
    example_rows JSONB,   -- 1-2 sample rows
    usage_notes TEXT      -- how/when to use
);


INSERT INTO ai_schema_context (
    table_name,
    description,
    columns,
    example_rows,
    usage_notes
) VALUES (
    'account_revenue_daily_v1',

    'Stores daily revenue data per shopper group for each account. Includes total row and shopper-level breakdown.',

    '{
        "account_id": "Unique client identifier",
        "date": "Date of revenue data",
        "shopper_group_name": "Type of shopper group or ''total''",
        "revenue": "Actual revenue generated",
        "potential_revenue": "Missed revenue opportunity",
        "is_ab_test": "Whether A/B test is active",
        "split": "Traffic split percentage",
        "shopper_phase": "Lifecycle stage (SUBSCRIBED, POC, etc)",
        "shopper_status": "Active or InActive"
    }',

    '[
  {
    "id": 202,
    "account_id": 376,
    "date": "2026-01-01",
    "shopper_group_name": "Frustrated Shoppers",
    "revenue": 4389.13,
    "potential_revenue": 0,
    "is_ab_test": false,
    "split": 100,
    "shopper_phase": "SUBSCRIBED_CANCELLED",
    "shopper_status": "InActive",
    "created_at": "2026-03-29 08:38:05.520397"
  },
  {
    "id": 203,
    "account_id": 376,
    "date": "2026-01-01",
    "shopper_group_name": "total",
    "revenue": 14297.93,
    "potential_revenue": 6098.409879348418,
    "is_ab_test": null,
    "split": null,
    "shopper_phase": null,
    "shopper_status": null,
    "created_at": "2026-03-29 08:38:05.520397"
  }
]',

    'Use this table for all revenue-related queries. Prefer this over raw data. Use shopper_group_name = ''total'' for total revenue.'
);

DROP table account_revenue_raw;
CREATE TABLE account_revenue_raw (
    id SERIAL PRIMARY KEY,
    account_id INT,
    date DATE,

    source TEXT, -- e.g. 'evaluate_account_revenue_overview'

    raw_json JSONB,

    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE account_revenue_daily_v1 (
    id SERIAL PRIMARY KEY,

    account_id INT,
    date DATE,

    shopper_group_name TEXT, -- includes 'total'

    revenue NUMERIC,
    potential_revenue NUMERIC,

    is_ab_test BOOLEAN,
    split INT,

    -- phase (business lifecycle)
    shopper_phase TEXT,              -- e.g. SUBSCRIBED, POC_CANCELLED

    -- state (status)
    shopper_status TEXT,             -- e.g. Active, InActive

    created_at TIMESTAMP DEFAULT NOW()
);


ALTER TABLE account_revenue_raw
ADD CONSTRAINT unique_account_date UNIQUE (account_id, date);

CREATE OR REPLACE FUNCTION process_account_revenue_v1()
RETURNS TRIGGER AS $$
DECLARE
    key TEXT;
    value JSONB;
BEGIN
    FOR key, value IN
        SELECT * FROM jsonb_each(NEW.raw_json)
    LOOP
        -- Skip total here, handle separately
        IF key = 'total' THEN
            CONTINUE;
        END IF;

        INSERT INTO account_revenue_daily_v1 (
            account_id,
            date,
            shopper_group_name,
            revenue,
            potential_revenue,
            is_ab_test,
            split,
            shopper_phase,
            shopper_status
        )
        VALUES (
            NEW.account_id,
            NEW.date,
            value->>'shopper_group_name',
            (value->>'revenue_raw')::NUMERIC,
            COALESCE((value->>'potential_revenue_raw')::NUMERIC, 0),
            (value->>'shopper_current_ab_test')::BOOLEAN,
            COALESCE((value->>'shopper_current_split')::INT, 0),
            value->>'shopper_current_phase',
            value->>'shopper_current_phase_label'
        );
    END LOOP;

    -- ✅ Insert TOTAL row
    INSERT INTO account_revenue_daily_v1 (
        account_id,
        date,
        shopper_group_name,
        revenue,
        potential_revenue,
        is_ab_test,
        split,
        shopper_phase,
        shopper_status
    )
    VALUES (
        NEW.account_id,
        NEW.date,
        'total',
        (NEW.raw_json->'total'->>'account_total_revenue_raw')::NUMERIC,
        (NEW.raw_json->'total'->>'account_total_potential_raw')::NUMERIC,
        NULL,
        NULL,
        NULL,
        NULL
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_insert_account_revenue_v1
AFTER INSERT ON account_revenue_raw
FOR EACH ROW
EXECUTE FUNCTION process_account_revenue_v1();

CREATE OR REPLACE FUNCTION delete_account_revenue_v1()
RETURNS TRIGGER AS $$
BEGIN
    IF OLD.account_id IS NULL OR OLD.date IS NULL THEN
        RAISE EXCEPTION 'Invalid delete operation';
    END IF;

    DELETE FROM account_revenue_daily_v1
    WHERE account_id = OLD.account_id
      AND date = OLD.date;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_delete_account_revenue_v1
AFTER DELETE ON account_revenue_raw
FOR EACH ROW
EXECUTE FUNCTION delete_account_revenue_v1();


CREATE TABLE account_revenue_job_log (
    id SERIAL PRIMARY KEY,
    account_id INT,
    date DATE,
    status TEXT,
    error TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI Database: Accounts
CREATE TABLE dim_account (
    account_id INTEGER NOT NULL PRIMARY KEY,
    domain     TEXT UNIQUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- AI Database: Embeddings
drop table analytics_ai_embeddings;
CREATE TABLE analytics_ai_embeddings (
    id SERIAL PRIMARY KEY,

    content TEXT NOT NULL,
    embedding VECTOR(1536),

    type TEXT,          -- 'schema', 'dynamic_data', 'learning', 'query_pattern'
    source TEXT,        -- 'raw_extraction', 'human_input', 'system'

    version TEXT DEFAULT 'v1',

    metadata JSONB,     -- flexible context (table_name, tags, etc.)

    created_at TIMESTAMP DEFAULT NOW()
);


CREATE INDEX idx_embeddings_vector
ON analytics_ai_embeddings
USING ivfflat (embedding vector_cosine_ops);

drop table analytics_ai_memory;
CREATE TABLE analytics_ai_memory (
    id SERIAL PRIMARY KEY,

    user_query TEXT,
    generated_sql TEXT,
    result_summary TEXT,

    embedding VECTOR(1536),

    metadata JSONB,

    created_at TIMESTAMP DEFAULT NOW()
);




INSERT INTO analytics_ai_embeddings (content, type, source, metadata)
VALUES (
$$
Table: account_revenue_daily_v1

Stores daily revenue per shopper group for each account.

Important fields:
- shopper_group_name: type of shopper or 'total'
- revenue: actual revenue
- potential_revenue: missed opportunity
- shopper_phase: lifecycle stage like SUBSCRIBED, POC, CANCELLED
- shopper_status: Active or InActive

Usage:
- Use this table for revenue queries
- Use shopper_group_name = 'total' for total revenue
- Use shopper_phase to filter subscription status
- Use shopper_status for active/inactive services
$$,
'schema',
'system',
'{"table": "account_revenue_daily_v1"}'
);

INSERT INTO analytics_ai_embeddings (content, type, source, metadata)
VALUES (
$$
Table: dim_account

Maps account_id to domain name.

Use this table when user asks about client or domain.
Join with account_revenue_daily_v1 using account_id.
$$,
'schema',
'system',
'{"table": "dim_account"}'
);




INSERT INTO analytics_ai_embeddings (content, type, source, metadata)
VALUES (
$$
Shopper phases observed:
- SUBSCRIBED
- SUBSCRIBED_CANCELLED
- POC_CANCELLED

These represent lifecycle stages of shopper services.

Shopper status values:
- Active
- InActive

Active means service is running.
InActive means service is disabled or stopped.

Shopper groups include:
- Wrong Coupon Shoppers
- Hesitant Shoppers
- Price Comparison / Ads
- Coupon & Cashback
- Wishlist Shoppers
- Frustrated Shoppers
$$,
'dynamic_data',
'raw_extraction',
'{"source": "account_revenue_raw"}'
);



INSERT INTO analytics_ai_embeddings (content, type, source, metadata)
VALUES (
$$
SUBSCRIBED represents paying clients.

SUBSCRIBED_CANCELLED represents users who were subscribed but cancelled.

POC_CANCELLED represents trial users who did not continue.

Active means service is currently running.

InActive means service is disabled or stopped.
$$,
'learning',
'human_input',
'{}'
);



INSERT INTO analytics_ai_embeddings (content, type, source, metadata)
VALUES (
$$
User Query:
Which clients have all shoppers subscribed?

Logic:
- Use latest date if not provided
- Group by account
- Check all shopper groups

SQL Pattern:
HAVING COUNT(*) = COUNT(
  CASE WHEN shopper_phase LIKE 'SUBSCRIBED%' THEN 1 END
)
$$,
'query_pattern',
'system',
'{}'
);