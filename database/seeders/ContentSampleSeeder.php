<?php

namespace Database\Seeders;

use App\Models\Faq;
use App\Models\FaqCategory;
use App\Models\ImportantLink;
use App\Models\QuickReplyTopic;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

/** Loads the sample quick replies, FAQs and links. Prices in replies are template variables, never numbers. */
class ContentSampleSeeder extends Seeder
{
    public function run(): void
    {
        $reference = json_decode(file_get_contents(__DIR__.'/data/content-sample.json') ?: '', true, flags: JSON_THROW_ON_ERROR);

        DB::transaction(function () use ($reference): void {
            if (QuickReplyTopic::query()->exists() || Faq::query()->exists() || ImportantLink::query()->exists()) {
                return;
            }

            foreach ($reference['topics'] as $position => $topic) {
                QuickReplyTopic::query()->create($topic + ['position' => $position + 1]);
            }
            $categories = [];
            foreach ($reference['faq_categories'] as $position => $name) {
                $categories[$name] = FaqCategory::query()->create(['name' => $name, 'position' => $position + 1])->id;
            }
            foreach ($reference['faqs'] as $position => $faq) {
                Faq::query()->create([
                    'faq_category_id' => $categories[$faq['category']],
                    'question' => $faq['question'],
                    'answer' => $faq['answer'],
                    'position' => $position + 1,
                ]);
            }
            foreach ($reference['links'] as $position => $link) {
                ImportantLink::query()->create($link + ['position' => $position + 1]);
            }
        });
    }
}
