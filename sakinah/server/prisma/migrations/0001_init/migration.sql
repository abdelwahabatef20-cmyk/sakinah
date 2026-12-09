-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "LicenseStatus" AS ENUM ('unverified', 'cleared', 'rejected');

-- CreateEnum
CREATE TYPE "LicenseContentType" AS ENUM ('QURAN_AYAH', 'HADITH', 'TAFSIR_ENTRY', 'MEDIA', 'RECITATION', 'ZIKR');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('draft', 'pending_review', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "CompetitionStatus" AS ENUM ('draft', 'published', 'running', 'closed', 'results');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('pending', 'approved', 'rejected');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('competition', 'reply', 'content', 'system');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "avatar_url" TEXT,
    "language" TEXT NOT NULL DEFAULT 'ar',
    "theme" TEXT NOT NULL DEFAULT 'light',
    "reader_font_size" INTEGER NOT NULL DEFAULT 26,
    "default_reciter" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "email_verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label_ar" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,
    "is_system" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label_ar" TEXT NOT NULL,
    "label_en" TEXT NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_roles" (
    "user_id" TEXT NOT NULL,
    "role_id" TEXT NOT NULL,

    CONSTRAINT "user_roles_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "role_permissions" (
    "role_id" TEXT NOT NULL,
    "permission_id" TEXT NOT NULL,

    CONSTRAINT "role_permissions_pkey" PRIMARY KEY ("role_id","permission_id")
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "revoked_at" TIMESTAMP(3),
    "user_agent" TEXT,
    "ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_reset_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_reset_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "email_verification_tokens" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "surahs" (
    "id" INTEGER NOT NULL,
    "number" INTEGER NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "translation_en" TEXT NOT NULL,
    "revelation_type" TEXT NOT NULL,
    "ayah_count" INTEGER NOT NULL,
    "first_juz" INTEGER NOT NULL,
    "page_start" INTEGER NOT NULL,
    "page_end" INTEGER NOT NULL,

    CONSTRAINT "surahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ayahs" (
    "id" INTEGER NOT NULL,
    "surah_id" INTEGER NOT NULL,
    "number_in_surah" INTEGER NOT NULL,
    "global_number" INTEGER NOT NULL,
    "text_uthmani" TEXT NOT NULL,
    "text_simple" TEXT NOT NULL,
    "translation" TEXT,
    "juz" INTEGER NOT NULL,
    "hizb_quarter" INTEGER NOT NULL,
    "page" INTEGER NOT NULL,
    "sajda" BOOLEAN NOT NULL DEFAULT false,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "ayahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reciters" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "origin_ar" TEXT,
    "origin_en" TEXT,
    "bio_ar" TEXT,
    "bio_en" TEXT,
    "image_url" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "reciters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recitation_audio" (
    "id" TEXT NOT NULL,
    "reciter_id" TEXT NOT NULL,
    "surah_id" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "duration_seconds" INTEGER,
    "bitrate" INTEGER,
    "source" TEXT,
    "license_note" TEXT,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "recitation_audio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tafsir_books" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "author_ar" TEXT,
    "author_en" TEXT,
    "language" TEXT NOT NULL DEFAULT 'ar',
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',

    CONSTRAINT "tafsir_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tafsir_entries" (
    "id" TEXT NOT NULL,
    "book_id" TEXT NOT NULL,
    "ayah_id" INTEGER NOT NULL,
    "text" TEXT NOT NULL,
    "source_ref" TEXT,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "tafsir_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hadith_collections" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "author_ar" TEXT,
    "hadith_count" INTEGER NOT NULL DEFAULT 0,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',

    CONSTRAINT "hadith_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hadith_books" (
    "id" TEXT NOT NULL,
    "collection_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "hadith_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "hadith_books_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hadiths" (
    "id" TEXT NOT NULL,
    "book_id" TEXT NOT NULL,
    "number_in_book" INTEGER NOT NULL,
    "text_ar" TEXT NOT NULL,
    "text_en" TEXT,
    "narrator" TEXT,
    "grade" TEXT,
    "grade_by" TEXT,
    "reference" TEXT,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "hadiths_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "azkar_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "azkar_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "zikrs" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "text_ar" TEXT NOT NULL,
    "translation_en" TEXT,
    "repeat_count" INTEGER NOT NULL DEFAULT 1,
    "source" TEXT,
    "virtue" TEXT,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "zikrs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "media_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "title_ar" TEXT,
    "title_en" TEXT,
    "url" TEXT NOT NULL,
    "thumb_url" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "credit" TEXT,
    "license" TEXT,
    "license_url" TEXT,
    "source_url" TEXT,
    "review_status" "ReviewStatus" NOT NULL DEFAULT 'pending_review',
    "published_at" TIMESTAMP(3),

    CONSTRAINT "media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_ayahs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ayah_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_ayahs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_hadiths" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "hadith_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_hadiths_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_zikrs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "zikr_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_zikrs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "favorite_media" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "media_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bookmarks" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ayah_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "colour" TEXT NOT NULL DEFAULT 'gold',
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bookmarks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "highlights" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "ayah_id" INTEGER NOT NULL,
    "start_offset" INTEGER NOT NULL,
    "end_offset" INTEGER NOT NULL,
    "colour" TEXT NOT NULL DEFAULT 'gold',
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "highlights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_progress" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "surah_id" INTEGER NOT NULL,
    "ayah_id" INTEGER NOT NULL,
    "juz" INTEGER,
    "page" INTEGER,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reading_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reading_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "surah_id" INTEGER NOT NULL,
    "from_ayah" INTEGER NOT NULL,
    "to_ayah" INTEGER NOT NULL,
    "pages" INTEGER NOT NULL DEFAULT 0,
    "seconds" INTEGER NOT NULL,
    "device" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL,
    "ended_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reading_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "achievements" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_ar" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "description_ar" TEXT,
    "description_en" TEXT,
    "icon" TEXT,

    CONSTRAINT "achievements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_achievements" (
    "user_id" TEXT NOT NULL,
    "achievement_id" TEXT NOT NULL,
    "awarded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_achievements_pkey" PRIMARY KEY ("user_id","achievement_id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title_ar" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "body_ar" TEXT,
    "body_en" TEXT,
    "link" TEXT,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competitions" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title_ar" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "description_ar" TEXT,
    "description_en" TEXT,
    "type" TEXT NOT NULL DEFAULT 'recitation',
    "rules_ar" TEXT,
    "rules_en" TEXT,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "ends_at" TIMESTAMP(3) NOT NULL,
    "status" "CompetitionStatus" NOT NULL DEFAULT 'draft',
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competitions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competition_registrations" (
    "id" TEXT NOT NULL,
    "competition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "registered_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'registered',

    CONSTRAINT "competition_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submissions" (
    "id" TEXT NOT NULL,
    "registration_id" TEXT NOT NULL,
    "submitted_by_id" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "unit" TEXT NOT NULL DEFAULT 'score',
    "evidence_url" TEXT,
    "note" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'pending',
    "submitted_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" TIMESTAMP(3),
    "review_reason" TEXT,

    CONSTRAINT "submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_reviews" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "reviewer_id" TEXT NOT NULL,
    "decision" "SubmissionStatus" NOT NULL,
    "reason" TEXT,
    "reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "competition_results" (
    "id" TEXT NOT NULL,
    "competition_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,
    "score" DOUBLE PRECISION NOT NULL,
    "approved_units" INTEGER NOT NULL,
    "finalised_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "competition_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "content_licenses" (
    "id" TEXT NOT NULL,
    "content_type" "LicenseContentType" NOT NULL,
    "source_name" TEXT NOT NULL,
    "source_url" TEXT,
    "license_name" TEXT NOT NULL,
    "license_url" TEXT,
    "rights_holder" TEXT,
    "permission_ref" TEXT,
    "terms_summary" TEXT,
    "retrieved_at" TIMESTAMP(3),
    "status" "LicenseStatus" NOT NULL DEFAULT 'unverified',
    "verified_by" TEXT,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "ayah_id" INTEGER,
    "hadith_id" TEXT,
    "tafsir_entry_id" TEXT,
    "media_id" TEXT,
    "recitation_id" TEXT,
    "zikr_id" TEXT,

    CONSTRAINT "content_licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT,
    "before" JSONB,
    "after" JSONB,
    "ip" TEXT,
    "request_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "roles_name_key" ON "roles"("name");

-- CreateIndex
CREATE UNIQUE INDEX "permissions_key_key" ON "permissions"("key");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "password_reset_tokens_token_hash_key" ON "password_reset_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "password_reset_tokens_user_id_idx" ON "password_reset_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "email_verification_tokens_token_hash_key" ON "email_verification_tokens"("token_hash");

-- CreateIndex
CREATE INDEX "email_verification_tokens_user_id_idx" ON "email_verification_tokens"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "surahs_number_key" ON "surahs"("number");

-- CreateIndex
CREATE UNIQUE INDEX "ayahs_global_number_key" ON "ayahs"("global_number");

-- CreateIndex
CREATE INDEX "ayahs_surah_id_number_in_surah_idx" ON "ayahs"("surah_id", "number_in_surah");

-- CreateIndex
CREATE UNIQUE INDEX "ayahs_surah_id_number_in_surah_key" ON "ayahs"("surah_id", "number_in_surah");

-- CreateIndex
CREATE UNIQUE INDEX "reciters_slug_key" ON "reciters"("slug");

-- CreateIndex
CREATE INDEX "recitation_audio_surah_id_idx" ON "recitation_audio"("surah_id");

-- CreateIndex
CREATE UNIQUE INDEX "recitation_audio_reciter_id_surah_id_key" ON "recitation_audio"("reciter_id", "surah_id");

-- CreateIndex
CREATE UNIQUE INDEX "tafsir_books_slug_key" ON "tafsir_books"("slug");

-- CreateIndex
CREATE INDEX "tafsir_entries_ayah_id_idx" ON "tafsir_entries"("ayah_id");

-- CreateIndex
CREATE UNIQUE INDEX "tafsir_entries_book_id_ayah_id_key" ON "tafsir_entries"("book_id", "ayah_id");

-- CreateIndex
CREATE UNIQUE INDEX "hadith_collections_slug_key" ON "hadith_collections"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "hadith_books_collection_id_number_key" ON "hadith_books"("collection_id", "number");

-- CreateIndex
CREATE INDEX "hadiths_book_id_idx" ON "hadiths"("book_id");

-- CreateIndex
CREATE UNIQUE INDEX "hadiths_book_id_number_in_book_key" ON "hadiths"("book_id", "number_in_book");

-- CreateIndex
CREATE UNIQUE INDEX "azkar_categories_slug_key" ON "azkar_categories"("slug");

-- CreateIndex
CREATE INDEX "zikrs_category_id_idx" ON "zikrs"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "media_categories_slug_key" ON "media_categories"("slug");

-- CreateIndex
CREATE INDEX "media_category_id_idx" ON "media"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_ayahs_user_id_ayah_id_key" ON "favorite_ayahs"("user_id", "ayah_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_hadiths_user_id_hadith_id_key" ON "favorite_hadiths"("user_id", "hadith_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_zikrs_user_id_zikr_id_key" ON "favorite_zikrs"("user_id", "zikr_id");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_media_user_id_media_id_key" ON "favorite_media"("user_id", "media_id");

-- CreateIndex
CREATE INDEX "bookmarks_user_id_created_at_idx" ON "bookmarks"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "bookmarks_user_id_ayah_id_name_key" ON "bookmarks"("user_id", "ayah_id", "name");

-- CreateIndex
CREATE INDEX "highlights_user_id_ayah_id_idx" ON "highlights"("user_id", "ayah_id");

-- CreateIndex
CREATE UNIQUE INDEX "reading_progress_user_id_key" ON "reading_progress"("user_id");

-- CreateIndex
CREATE INDEX "reading_sessions_user_id_started_at_idx" ON "reading_sessions"("user_id", "started_at");

-- CreateIndex
CREATE UNIQUE INDEX "achievements_slug_key" ON "achievements"("slug");

-- CreateIndex
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "competitions_slug_key" ON "competitions"("slug");

-- CreateIndex
CREATE INDEX "competitions_status_ends_at_idx" ON "competitions"("status", "ends_at");

-- CreateIndex
CREATE UNIQUE INDEX "competition_registrations_competition_id_user_id_key" ON "competition_registrations"("competition_id", "user_id");

-- CreateIndex
CREATE INDEX "submissions_registration_id_status_idx" ON "submissions"("registration_id", "status");

-- CreateIndex
CREATE INDEX "submission_reviews_submission_id_idx" ON "submission_reviews"("submission_id");

-- CreateIndex
CREATE INDEX "competition_results_competition_id_rank_idx" ON "competition_results"("competition_id", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "competition_results_competition_id_user_id_key" ON "competition_results"("competition_id", "user_id");

-- CreateIndex
CREATE INDEX "content_licenses_status_content_type_idx" ON "content_licenses"("status", "content_type");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE INDEX "audit_logs_entity_entity_id_idx" ON "audit_logs"("entity", "entity_id");

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "password_reset_tokens" ADD CONSTRAINT "password_reset_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_verification_tokens" ADD CONSTRAINT "email_verification_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ayahs" ADD CONSTRAINT "ayahs_surah_id_fkey" FOREIGN KEY ("surah_id") REFERENCES "surahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recitation_audio" ADD CONSTRAINT "recitation_audio_reciter_id_fkey" FOREIGN KEY ("reciter_id") REFERENCES "reciters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recitation_audio" ADD CONSTRAINT "recitation_audio_surah_id_fkey" FOREIGN KEY ("surah_id") REFERENCES "surahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tafsir_entries" ADD CONSTRAINT "tafsir_entries_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "tafsir_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tafsir_entries" ADD CONSTRAINT "tafsir_entries_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hadith_books" ADD CONSTRAINT "hadith_books_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "hadith_collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hadiths" ADD CONSTRAINT "hadiths_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "hadith_books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "zikrs" ADD CONSTRAINT "zikrs_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "azkar_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media" ADD CONSTRAINT "media_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "media_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_ayahs" ADD CONSTRAINT "favorite_ayahs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_ayahs" ADD CONSTRAINT "favorite_ayahs_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_hadiths" ADD CONSTRAINT "favorite_hadiths_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_hadiths" ADD CONSTRAINT "favorite_hadiths_hadith_id_fkey" FOREIGN KEY ("hadith_id") REFERENCES "hadiths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_zikrs" ADD CONSTRAINT "favorite_zikrs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_zikrs" ADD CONSTRAINT "favorite_zikrs_zikr_id_fkey" FOREIGN KEY ("zikr_id") REFERENCES "zikrs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_media" ADD CONSTRAINT "favorite_media_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_media" ADD CONSTRAINT "favorite_media_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bookmarks" ADD CONSTRAINT "bookmarks_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "highlights" ADD CONSTRAINT "highlights_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_surah_id_fkey" FOREIGN KEY ("surah_id") REFERENCES "surahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_progress" ADD CONSTRAINT "reading_progress_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reading_sessions" ADD CONSTRAINT "reading_sessions_surah_id_fkey" FOREIGN KEY ("surah_id") REFERENCES "surahs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_achievement_id_fkey" FOREIGN KEY ("achievement_id") REFERENCES "achievements"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competitions" ADD CONSTRAINT "competitions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_registrations" ADD CONSTRAINT "competition_registrations_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_registrations" ADD CONSTRAINT "competition_registrations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_registration_id_fkey" FOREIGN KEY ("registration_id") REFERENCES "competition_registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_submitted_by_id_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_reviews" ADD CONSTRAINT "submission_reviews_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_reviews" ADD CONSTRAINT "submission_reviews_reviewer_id_fkey" FOREIGN KEY ("reviewer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_results" ADD CONSTRAINT "competition_results_competition_id_fkey" FOREIGN KEY ("competition_id") REFERENCES "competitions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "competition_results" ADD CONSTRAINT "competition_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_ayah_id_fkey" FOREIGN KEY ("ayah_id") REFERENCES "ayahs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_hadith_id_fkey" FOREIGN KEY ("hadith_id") REFERENCES "hadiths"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_tafsir_entry_id_fkey" FOREIGN KEY ("tafsir_entry_id") REFERENCES "tafsir_entries"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_recitation_id_fkey" FOREIGN KEY ("recitation_id") REFERENCES "recitation_audio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_zikr_id_fkey" FOREIGN KEY ("zikr_id") REFERENCES "zikrs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_licenses" ADD CONSTRAINT "content_licenses_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

