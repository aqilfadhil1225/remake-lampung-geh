<?php

namespace Database\Seeders;

use App\Models\Page;
use Illuminate\Database\Seeder;

class PageSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        Page::firstOrCreate(
            ['slug' => 'about'],
            [
                'title' => 'Tentang Kami',
                'content' => 'LampungGeh adalah portal berita dan informasi yang menyediakan karya jurnalistik lokal, regional, dan nasional. Kami hadir untuk memberikan ruang bagi para pencari berita untuk mengikuti serta mendukung karya jurnalisme, dengan editorial independence dalam setiap proses penyiapan konten.',
            ],
        );

        Page::firstOrCreate(
            ['slug' => 'pedoman-media'],
            [
                'title' => 'Pedoman Media Siber',
                'content' => 'Pedoman Media Siber LampungGeh adalah acuan internal penyiapan, penyajian, dan interaksi berita melalui media siber. Dokumen ini mengatur etika jurnalistik, batasan konten, serta tata cara publikasi yang wajib dipatuhi oleh seluruh kontributor dan mitra redaksi.',
            ],
        );

        Page::firstOrCreate(
            ['slug' => 'kontak'],
            [
                'title' => 'Kontak',
                'content' => 'Hubungi redaksi LampungGeh melalui surel redaksi@lampunggeh.id, telepon (0721) 000-000, atau kunjungi kantor redaksi di Jalan Kartini No. 1, Bandar Lampung. Untuk kiriman berita, foto, dan tanggapan pembaca, silakan gunakan formulir kontak yang tersedia.',
            ],
        );

        Page::firstOrCreate(
            ['slug' => 'redaksi'],
            [
                'title' => 'Redaksi',
                'content' => 'Redaksi LampungGeh dipimpin oleh Pemimpin Redaksi dengan didukung jajaran editor, reporter, dan kontributor di seluruh kabupaten/kota di Provinsi Lampung. Setiap konten diproses melalui alur kurasi, verifikasi fakta, dan persetujuan editor sebelum diterbitkan.',
            ],
        );
    }
}
