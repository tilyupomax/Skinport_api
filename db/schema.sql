create table if not exists users (
    id serial primary key,
    email text not null unique,
    balance numeric(12, 2) not null default 0,
    created_at timestamptz not null default now()
);

create table if not exists products (
    id serial primary key,
    name text not null,
    price numeric(12, 2) not null,
    created_at timestamptz not null default now()
);

create table if not exists purchases (
    id serial primary key,
    user_id integer not null references users(id) on delete cascade,
    product_id integer not null references products(id) on delete cascade,
    quantity integer not null check (quantity > 0),
    total_price numeric(12, 2) not null,
    created_at timestamptz not null default now()
);

insert into users (email, balance) values
    ('cliente@example.com', 250.00)
    on conflict (email) do nothing;

insert into products (name, price) values
    ('Nebula Gloves', 19.95),
    ('Pulse Knife', 84.99),
    ('Eclipse Rifle', 129.49)
    on conflict do nothing;
