<?php

namespace App\Filament\Resources;

use App\Filament\Resources\AdvertisementResource\Pages;
use App\Models\Advertisement;
use Closure;
use Filament\Forms;
use Filament\Forms\Form;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;

class AdvertisementResource extends Resource
{
    protected static ?string $model = Advertisement::class;

    protected static ?string $navigationIcon = 'heroicon-o-megaphone';

    protected static ?string $navigationGroup = 'Monetisasi';

    protected static ?string $navigationLabel = 'Slot Iklan';

    protected static ?string $modelLabel = 'Iklan';

    protected static ?string $pluralModelLabel = 'Slot Iklan';

    protected static ?int $navigationSort = 1;

    public static function form(Form $form): Form
    {
        return $form
            ->schema([
                Forms\Components\Section::make('Informasi Iklan')
                    ->schema([
                        Forms\Components\TextInput::make('title')
                            ->label('Judul Kampanye')
                            ->required()
                            ->maxLength(150),
                        Forms\Components\Select::make('slot')
                            ->label('Posisi Slot')
                            ->options(Advertisement::SLOT_OPTIONS)
                            ->required()
                            ->live()
                            ->native(false),
                        Forms\Components\FileUpload::make('image_path')
                            ->label('Banner Iklan')
                            ->disk('public')
                            ->directory('ads')
                            ->image()
                            ->imageEditor()
                            ->maxSize(2048)
                            ->required()
                            ->helperText(fn (Forms\Get $get): string => Advertisement::SLOT_SIZE_HINTS[$get('slot')] ?? 'Pilih posisi slot untuk melihat rekomendasi ukuran gambar. Maksimal 2 MB (JPG/PNG/WebP).'),
                        Forms\Components\TextInput::make('target_url')
                            ->label('URL Tujuan (Link Klik)')
                            ->placeholder('https://contoh.com/promo')
                            ->maxLength(500)
                            ->nullable()
                            ->rule(fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                                if (! Advertisement::isValidTargetUrl(is_string($value) ? $value : null)) {
                                    $fail('URL tujuan tidak valid. Hanya http(s):// atau path relatif / yang diizinkan.');
                                }
                            }),
                        Forms\Components\TextInput::make('alt_text')
                            ->label('Teks Alternatif (Alt)')
                            ->maxLength(255)
                            ->nullable(),
                    ])
                    ->columns(2),
                Forms\Components\Section::make('Jadwal & Status Tayang')
                    ->schema([
                        Forms\Components\DateTimePicker::make('starts_at')
                            ->label('Mulai Tayang (WIB)')
                            ->timezone('Asia/Jakarta')
                            ->seconds(false)
                            ->nullable()
                            ->helperText('Kosongkan agar langsung tayang setelah disimpan.'),
                        Forms\Components\DateTimePicker::make('expires_at')
                            ->label('Kedaluwarsa / Expired (WIB)')
                            ->timezone('Asia/Jakarta')
                            ->seconds(false)
                            ->nullable()
                            ->after('starts_at')
                            ->helperText('Kosongkan jika iklan tayang tanpa batas waktu.'),
                        Forms\Components\TextInput::make('sort_order')
                            ->label('Urutan Tampil')
                            ->numeric()
                            ->default(0),
                        Forms\Components\Toggle::make('is_active')
                            ->label('Aktif')
                            ->default(true),
                    ])
                    ->columns(2),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\ImageColumn::make('image_path')
                    ->label('Banner')
                    ->disk('public')
                    ->height(48),
                Tables\Columns\TextColumn::make('title')
                    ->label('Judul')
                    ->searchable()
                    ->sortable(),
                Tables\Columns\TextColumn::make('slot')
                    ->label('Slot')
                    ->badge()
                    ->formatStateUsing(fn (string $state): string => Advertisement::SLOT_OPTIONS[$state] ?? $state)
                    ->color('info'),
                Tables\Columns\TextColumn::make('status')
                    ->label('Status')
                    ->state(fn (Advertisement $record): string => $record->statusLabel())
                    ->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'Aktif' => 'success',
                        'Terjadwal' => 'warning',
                        'Kedaluwarsa' => 'danger',
                        default => 'gray',
                    }),
                Tables\Columns\TextColumn::make('starts_at')
                    ->label('Mulai (WIB)')
                    ->dateTime('d M Y H:i', 'Asia/Jakarta')
                    ->placeholder('Langsung')
                    ->sortable(),
                Tables\Columns\TextColumn::make('expires_at')
                    ->label('Kedaluwarsa (WIB)')
                    ->dateTime('d M Y H:i', 'Asia/Jakarta')
                    ->placeholder('Tanpa batas')
                    ->sortable(),
                Tables\Columns\ToggleColumn::make('is_active')
                    ->label('Aktif'),
                Tables\Columns\TextColumn::make('sort_order')
                    ->label('Urutan')
                    ->sortable(),
            ])
            ->defaultSort('sort_order')
            ->filters([
                Tables\Filters\SelectFilter::make('slot')
                    ->label('Slot')
                    ->options(Advertisement::SLOT_OPTIONS),
                Tables\Filters\TernaryFilter::make('active_now')
                    ->label('Sedang Tayang')
                    ->queries(
                        true: fn (Builder $query): Builder => $query->active(),
                        false: fn (Builder $query): Builder => $query->where(function (Builder $q): void {
                            $q->where('is_active', false)
                                ->orWhere('expires_at', '<=', now())
                                ->orWhere('starts_at', '>', now());
                        }),
                    ),
            ])
            ->actions([
                Tables\Actions\EditAction::make(),
                Tables\Actions\DeleteAction::make(),
            ])
            ->bulkActions([
                Tables\Actions\BulkActionGroup::make([
                    Tables\Actions\DeleteBulkAction::make(),
                ]),
            ]);
    }

    public static function getPages(): array
    {
        return [
            'index' => Pages\ListAdvertisements::route('/'),
            'create' => Pages\CreateAdvertisement::route('/create'),
            'edit' => Pages\EditAdvertisement::route('/{record}/edit'),
        ];
    }
}
