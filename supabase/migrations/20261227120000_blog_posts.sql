-- Blogs: a third kind of post, next to fiction and true encounters.
-- They reuse the stories table, so review, comments, reactions, follows and
-- anonymous publishing all work the same way.
-- Run this BEFORE deploying the matching site update.
ALTER TYPE public.story_type ADD VALUE IF NOT EXISTS 'blog';
