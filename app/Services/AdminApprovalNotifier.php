<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AdminApprovalNotifier
{
    /**
     * Notify Superadmins (Email, SMS, WhatsApp) and the new registrant (Email, SMS, WhatsApp)
     * when a new family member signs up and awaits approval.
     */
    public function notifyNewRegistration(User $member): void
    {
        $reviewUrl = rtrim((string) config('app.url'), '/').'/admin/users?filter=pending';
        $phoneLine = $member->phone ? "Phone/WhatsApp: {$member->phone}" : 'Phone/WhatsApp: Not provided';

        // 1. Notify Superadmin(s)
        $adminSubject = "[Obeya Family Roots] New Member Awaiting Approval: {$member->name}";
        $adminBody = "A new family member has registered on Obeya Family Roots and is awaiting your approval:\n\n"
            ."Name: {$member->name}\n"
            ."Email: {$member->email}\n"
            ."{$phoneLine}\n\n"
            ."Review & Approve here:\n{$reviewUrl}";

        $adminShortMsg = "Obeya Family Roots: New member {$member->name} ({$member->email}"
            .($member->phone ? ", {$member->phone}" : '')
            .") is pending your approval. Review: {$reviewUrl}";

        foreach ($this->resolveAdminEmails() as $adminEmail) {
            $this->sendEmail($adminEmail, $adminSubject, $adminBody);
        }

        $adminSms = $this->normalizePhone((string) config('services.admin_alerts.phone', ''));
        if ($adminSms) {
            $this->sendTwilioSms($adminSms, $adminShortMsg);
        }

        $adminWa = $this->normalizePhone((string) config('services.admin_alerts.whatsapp', ''));
        if ($adminWa) {
            $this->sendTwilioWhatsApp($adminWa, $adminShortMsg);
        }

        // 2. Notify the new registrant that their account is Pending Admin Approval
        $memberSubject = 'Obeya Family Roots — Your Account Is Pending Admin Approval';
        $memberBody = "Hello {$member->name},\n\n"
            ."Thank you for registering on Obeya Family Roots.\n"
            ."To protect the privacy of our royal family archive, new accounts are reviewed by a family administrator before access is granted.\n\n"
            ."You will receive a confirmation as soon as your account is approved.\n\n"
            ."Warm regards,\nObeya Family Roots";

        $memberShortMsg = "Hello {$member->name}, your Obeya Family Roots registration was received and is Pending Admin Approval. You will be notified once approved.";

        $this->sendEmail($member->email, $memberSubject, $memberBody);

        $memberPhone = $this->normalizePhone((string) ($member->phone ?? ''));
        if ($memberPhone) {
            $this->sendTwilioSms($memberPhone, $memberShortMsg);
            $this->sendTwilioWhatsApp($memberPhone, $memberShortMsg);
        }
    }

    /**
     * Notify a member (Email, SMS, WhatsApp) when a Superadmin approves their account.
     */
    public function notifyMemberApproved(User $member): void
    {
        $loginUrl = rtrim((string) config('app.url'), '/').'/login';

        $subject = 'Obeya Family Roots — Your Account Has Been Approved!';
        $body = "Hello {$member->name},\n\n"
            ."Great news! Your Obeya Family Roots account has been approved by an administrator.\n\n"
            ."You can now sign in and explore the Obeya Royal Family Tree here:\n{$loginUrl}\n\n"
            ."Welcome home,\nObeya Family Roots";

        $shortMsg = "Welcome {$member->name}! Your Obeya Family Roots account is now approved. Sign in at {$loginUrl}";

        $this->sendEmail($member->email, $subject, $body);

        $memberPhone = $this->normalizePhone((string) ($member->phone ?? ''));
        if ($memberPhone) {
            $this->sendTwilioSms($memberPhone, $shortMsg);
            $this->sendTwilioWhatsApp($memberPhone, $shortMsg);
        }
    }

    /**
     * @return array<int, string>
     */
    private function resolveAdminEmails(): array
    {
        $configured = trim((string) config('services.admin_alerts.email', ''));
        if ($configured !== '') {
            return array_values(array_filter(array_map('trim', explode(',', $configured))));
        }

        return User::query()
            ->where('is_superadmin', true)
            ->whereNull('suspended_at')
            ->pluck('email')
            ->filter()
            ->values()
            ->all();
    }

    public function normalizePhone(string $raw): ?string
    {
        $cleaned = preg_replace('/[^\d+]/', '', trim($raw));
        if (! $cleaned || strlen(preg_replace('/\D/', '', $cleaned)) < 7) {
            return null;
        }

        // Default Nigerian local numbers starting with 0 to +234
        if (str_starts_with($cleaned, '0') && strlen($cleaned) === 11) {
            return '+234'.substr($cleaned, 1);
        }

        if (! str_starts_with($cleaned, '+')) {
            return '+'.$cleaned;
        }

        return $cleaned;
    }

    private function sendEmail(string $to, string $subject, string $body): void
    {
        try {
            Mail::raw($body, function ($message) use ($to, $subject) {
                $message->to($to)->subject($subject);
            });
        } catch (\Throwable $e) {
            Log::warning('AdminApprovalNotifier email failed', [
                'to' => $to,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function sendTwilioSms(string $toPhone, string $body): void
    {
        $sid = (string) config('services.twilio.sid', '');
        $token = (string) config('services.twilio.token', '');
        $from = (string) config('services.twilio.sms_from', '');

        if ($sid === '' || $token === '' || $from === '') {
            return;
        }

        try {
            $response = Http::withBasicAuth($sid, $token)
                ->asForm()
                ->timeout(8)
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                    'From' => $from,
                    'To' => $toPhone,
                    'Body' => $body,
                ]);

            if (! $response->successful()) {
                Log::warning('AdminApprovalNotifier Twilio SMS failed', [
                    'to' => $toPhone,
                    'status' => $response->status(),
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('AdminApprovalNotifier Twilio SMS exception', [
                'to' => $toPhone,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function sendTwilioWhatsApp(string $toPhone, string $body): void
    {
        $sid = (string) config('services.twilio.sid', '');
        $token = (string) config('services.twilio.token', '');
        $from = (string) config('services.twilio.whatsapp_from', '');

        if ($sid === '' || $token === '' || $from === '') {
            return;
        }

        $formattedFrom = str_starts_with($from, 'whatsapp:') ? $from : "whatsapp:{$from}";
        $formattedTo = str_starts_with($toPhone, 'whatsapp:') ? $toPhone : "whatsapp:{$toPhone}";

        try {
            $response = Http::withBasicAuth($sid, $token)
                ->asForm()
                ->timeout(8)
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$sid}/Messages.json", [
                    'From' => $formattedFrom,
                    'To' => $formattedTo,
                    'Body' => $body,
                ]);

            if (! $response->successful()) {
                Log::warning('AdminApprovalNotifier Twilio WhatsApp failed', [
                    'to' => $toPhone,
                    'status' => $response->status(),
                ]);
            }
        } catch (\Throwable $e) {
            Log::warning('AdminApprovalNotifier Twilio WhatsApp exception', [
                'to' => $toPhone,
                'error' => $e->getMessage(),
            ]);
        }
    }
}
