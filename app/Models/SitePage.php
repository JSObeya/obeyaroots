<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SitePage extends Model
{
    public const SLUG_HOME = 'home';
    public const SLUG_ABOUT = 'about';

    protected $fillable = [
        'slug',
        'title',
        'content',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'content' => 'array',
        ];
    }

    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    /**
     * @return array<string, mixed>
     */
    public static function defaultHomeContent(): array
    {
        return [
            'hero_badge' => 'The Obeya Royal Family Heritage Archive',
            'hero_title' => 'Honouring our royal roots from Oklenyi to every generation.',
            'hero_subheading' => 'Preserving the royal lineage of the Obeya family across generations',
            'hero_subtitle' => 'Predominantly rooted in Okpokwu LGA of Benue State, Nigeria with our ancestral home in Oklenyi, Okpoga District, Obeya Family Roots unites our lineage from patriarch Ugada through Abah Ugada, Obeya Abah, Sunday Obeya, and Jonnie Sunday Obeya — preserving portraits, stories, and journeys for cousins at home and across the diaspora.',
            'location_subtitle' => 'Oklenyi · Okpoga District · Okpokwu LGA, Benue State',
            'pill_1' => 'Oklenyi, Okpoga District',
            'pill_2' => 'Okpokwu LGA, Benue State',
            'pill_3' => '7+ Generations & Growing',
            'primary_cta' => 'Explore the Family Tree',
            'secondary_cta' => 'Sign in',
            'feature_1_title' => 'Interactive Royal Tree',
            'feature_1_body' => 'Navigate every branch from Ugada downward, upload portraits for relatives, and collaborate across generations.',
            'feature_2_title' => 'Heirloom Vault & Stories',
            'feature_2_body' => 'Tag family photographs, certificates, and royal memories from Okpokwu, Abuja, Lagos, and relatives abroad.',
            'feature_3_title' => 'Migration Map & Privacy',
            'feature_3_body' => 'Trace family journeys from Oklenyi across Nigeria and the world inside a secure, member-controlled family archive.',
            'footer_text' => 'Obeya Family Roots — Private archive of the Obeya Royal Family (Oklenyi, Okpoga District, Okpokwu LGA, Benue State).',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function defaultAboutContent(): array
    {
        return [
            'badge' => 'Our Heritage & Story',
            'headline' => 'About the Obeya Royal Family',
            'intro' => 'The Obeya Royal Family is predominantly found in Okpokwu Local Government Area of Benue State, Nigeria, with deep ancestral roots in Oklenyi, Okpoga District.',
            'section_1_title' => 'Ancestral Roots in Oklenyi, Okpoga District',
            'section_1_body' => 'Our documented family lineage begins with our founding root patriarch, Ugada, whose descendants settled and flourished in Oklenyi within Okpoga District of Okpokwu LGA, Benue State. From Ugada came Abah Ugada and his siblings, followed by Obeya Abah and his siblings, Sunday Obeya and his siblings, and Jonnie Sunday Obeya alongside his siblings and their children.',
            'section_2_title' => 'Preserving Portraits, Stories & Journeys',
            'section_2_body' => 'As sons and daughters of the Obeya Royal Family have built lives across Benue State, Abuja, Lagos, and the global diaspora, this archive serves as a shared living home. Relatives can explore the family tree, upload portraits and historic documents, record stories from elders, and trace how generations moved across the world.',
            'section_3_title' => 'Privacy & Stewardship',
            'section_3_body' => 'Obeya Family Roots is built with family privacy first. Registered family members can explore the tree in read-only mode, while designated family editors and stewards keep dates, names, portraits, and oral histories accurate for future generations.',
            'contact_note' => 'Have a family photograph, correction, or story to add? Sign in or contact the family archive stewards to request Editor access.',
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function getContentForSlug(string $slug): array
    {
        $defaults = match ($slug) {
            self::SLUG_ABOUT => self::defaultAboutContent(),
            default => self::defaultHomeContent(),
        };

        $record = static::where('slug', $slug)->first();
        if (! $record || ! is_array($record->content)) {
            return $defaults;
        }

        return array_merge($defaults, $record->content);
    }
}
