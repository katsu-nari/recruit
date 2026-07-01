-- ============================================================================
-- 採用管理システム (Recruitment Management System)
-- Migration 0001: Extensions & Enum types
-- ============================================================================

-- UUID generation
create extension if not exists "pgcrypto" with schema public;

-- ---------------------------------------------------------------------------
-- Enum types
-- ---------------------------------------------------------------------------

-- システム利用者の権限
create type public.user_role as enum ('admin', 'user');

-- 選考ステータス（カンバンのカラムと一致させる）
create type public.application_status as enum (
  'applied',         -- 応募
  'screening',       -- 書類選考
  'interview_1',     -- 一次面接
  'interview_2',     -- 二次面接
  'interview_final', -- 最終面接
  'offer',           -- 内定
  'hired',           -- 入社
  'declined',        -- 辞退
  'rejected'         -- 不採用
);

-- 面接種別
create type public.interview_type as enum ('first', 'second', 'final');

-- 面接形式
create type public.interview_format as enum ('onsite', 'online');

-- 面接ステータス
create type public.interview_status as enum ('not_done', 'done', 'rescheduled', 'cancelled');

-- 添付ファイル種別
create type public.attachment_type as enum ('resume', 'resume_cv');

-- 重複候補の対応状況
create type public.duplicate_candidate_status as enum ('pending', 'confirmed_duplicate', 'confirmed_different');

-- CSV取込 行ステータス
create type public.import_row_status as enum ('success', 'duplicate', 'error');

-- CSV取込 バッチステータス
create type public.import_batch_status as enum ('pending', 'processing', 'completed', 'failed');

-- 通知チャネル（将来拡張）
create type public.notification_channel as enum ('email', 'teams');

-- 通知ステータス（将来拡張）
create type public.notification_status as enum ('pending', 'sent', 'failed');
