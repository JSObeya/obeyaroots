<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MediaStorageService
{
    public const ALLOWED_MEDIA_MIMES = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
    ];

    public const ALLOWED_PORTRAIT_MIMES = [
        'image/jpeg',
        'image/png',
        'image/webp',
    ];

    /**
     * Store a media upload in private storage, stripping EXIF metadata on display copies and generating a thumbnail.
     *
     * @return array{file_path: string, thumbnail_path: ?string, mime_type: string, file_size: int, original_filename: string}
     */
    public function storeMediaUpload(int $treeId, UploadedFile $file): array
    {
        $mime = $file->getMimeType() ?: 'application/octet-stream';
        $uuid = (string) Str::uuid();
        $dir = "lineage/trees/{$treeId}/media";

        Storage::disk('local')->makeDirectory($dir);

        if ($mime === 'application/pdf') {
            $path = "{$dir}/{$uuid}.pdf";
            Storage::disk('local')->put($path, file_get_contents($file->getRealPath()));

            return [
                'file_path' => $path,
                'thumbnail_path' => null,
                'mime_type' => 'application/pdf',
                'file_size' => (int) $file->getSize(),
                'original_filename' => Str::limit(basename($file->getClientOriginalName()), 240, ''),
            ];
        }

        // Re-encode image via GD to strip all EXIF/GPS metadata
        $ext = match ($mime) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            default => 'jpg',
        };

        $cleanPath = "{$dir}/{$uuid}.{$ext}";
        $thumbPath = "{$dir}/{$uuid}_thumb.jpg";

        $sourcePath = $file->getRealPath();
        $image = $this->createGdImage($sourcePath, $mime);

        if ($image) {
            $cleanAbs = Storage::disk('local')->path($cleanPath);
            $this->saveGdImage($image, $cleanAbs, $mime, 88);

            // Generate max 480px thumbnail
            $thumb = $this->resizeGdImage($image, 480, 480, false);
            $thumbAbs = Storage::disk('local')->path($thumbPath);
            imagejpeg($thumb, $thumbAbs, 82);
            imagedestroy($thumb);
            imagedestroy($image);

            $storedSize = (int) filesize($cleanAbs);
        } else {
            Storage::disk('local')->put($cleanPath, file_get_contents($sourcePath));
            $thumbPath = null;
            $storedSize = (int) $file->getSize();
        }

        return [
            'file_path' => $cleanPath,
            'thumbnail_path' => $thumbPath,
            'mime_type' => $mime,
            'file_size' => $storedSize,
            'original_filename' => Str::limit(basename($file->getClientOriginalName()), 240, ''),
        ];
    }

    /**
     * Store a person portrait in private storage (stripped of EXIF, plus 256px square thumbnail).
     *
     * @return array{portrait_path: string, portrait_thumb_path: string}
     */
    public function storePortraitUpload(int $treeId, UploadedFile $file): array
    {
        $mime = $file->getMimeType() ?: 'image/jpeg';
        $uuid = (string) Str::uuid();
        $dir = "lineage/trees/{$treeId}/portraits";

        Storage::disk('local')->makeDirectory($dir);

        $fullPath = "{$dir}/{$uuid}.jpg";
        $thumbPath = "{$dir}/{$uuid}_thumb.jpg";

        $image = $this->createGdImage($file->getRealPath(), $mime);
        if ($image) {
            $fullImg = $this->resizeGdImage($image, 800, 800, false);
            imagejpeg($fullImg, Storage::disk('local')->path($fullPath), 88);
            imagedestroy($fullImg);

            $thumbImg = $this->resizeGdImage($image, 256, 256, true);
            imagejpeg($thumbImg, Storage::disk('local')->path($thumbPath), 84);
            imagedestroy($thumbImg);
            imagedestroy($image);
        } else {
            Storage::disk('local')->put($fullPath, file_get_contents($file->getRealPath()));
            Storage::disk('local')->put($thumbPath, file_get_contents($file->getRealPath()));
        }

        return [
            'portrait_path' => $fullPath,
            'portrait_thumb_path' => $thumbPath,
        ];
    }

    public function deleteFileIfExists(?string $path): void
    {
        if ($path && Storage::disk('local')->exists($path)) {
            Storage::disk('local')->delete($path);
        }
    }

    private function createGdImage(string $path, string $mime): ?\GdImage
    {
        if (! extension_loaded('gd')) {
            return null;
        }

        $img = match ($mime) {
            'image/jpeg' => @imagecreatefromjpeg($path),
            'image/png' => @imagecreatefrompng($path),
            'image/webp' => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($path) : false,
            default => false,
        };

        return $img instanceof \GdImage ? $img : null;
    }

    private function saveGdImage(\GdImage $image, string $destPath, string $mime, int $quality = 85): void
    {
        match ($mime) {
            'image/png' => imagepng($image, $destPath, 6),
            'image/webp' => function_exists('imagewebp') ? imagewebp($image, $destPath, $quality) : imagejpeg($image, $destPath, $quality),
            default => imagejpeg($image, $destPath, $quality),
        };
    }

    private function resizeGdImage(\GdImage $src, int $maxW, int $maxH, bool $cropSquare): \GdImage
    {
        $srcW = imagesx($src);
        $srcH = imagesy($src);

        if ($cropSquare) {
            $side = min($srcW, $srcH);
            $srcX = (int) floor(($srcW - $side) / 2);
            $srcY = (int) floor(($srcH - $side) / 2);
            $dst = imagecreatetruecolor($maxW, $maxH);
            $white = imagecolorallocate($dst, 250, 248, 245);
            imagefill($dst, 0, 0, $white);
            imagecopyresampled($dst, $src, 0, 0, $srcX, $srcY, $maxW, $maxH, $side, $side);

            return $dst;
        }

        $ratio = min($maxW / max($srcW, 1), $maxH / max($srcH, 1), 1.0);
        $dstW = max(1, (int) round($srcW * $ratio));
        $dstH = max(1, (int) round($srcH * $ratio));

        $dst = imagecreatetruecolor($dstW, $dstH);
        $white = imagecolorallocate($dst, 250, 248, 245);
        imagefill($dst, 0, 0, $white);
        imagecopyresampled($dst, $src, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);

        return $dst;
    }
}
