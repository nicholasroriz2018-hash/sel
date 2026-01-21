-- Enable Realtime for specific tables
-- Run this in the Supabase SQL Editor

begin;
  -- Remove tables if they are already in the publication to avoid errors
  alter publication supabase_realtime drop table if exists suppliers;
  alter publication supabase_realtime drop table if exists products;

  -- Add tables to the realtime publication
  alter publication supabase_realtime add table suppliers;
  alter publication supabase_realtime add table products;
commit;
