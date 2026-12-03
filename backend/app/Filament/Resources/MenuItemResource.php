<?php

namespace App\Filament\Resources;

use App\Filament\Resources\MenuItemResource\Pages;
use App\Models\MenuItem;
use Closure;
use Filament\Forms;
use Filament\Forms\Form;
use Filament\Forms\Get;
use Filament\Resources\Resource;
use Filament\Tables;
use Filament\Tables\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class MenuItemResource extends Resource
{
    protected static ?string $model = MenuItem::class;

    protected static ?string $navigationIcon = 'heroicon-o-bars-3';

    protected static ?string $navigationGroup = 'Navigation';

    protected static ?int $navigationSort = 3;

    public static function form(Form $form): Form
    {
        return $form
            ->schema([
                Forms\Components\Select::make('location')
                    ->options(self::locationOptions())
                    ->required()
                    ->live()
                    ->default('header'),
                Forms\Components\TextInput::make('label')
                    ->required()
                    ->maxLength(100),
                Forms\Components\Select::make('type')
                    ->options(self::typeOptions())
                    ->required()
                    ->live(),
                Forms\Components\Select::make('category_id')
                    ->relationship('category', 'name')
                    ->searchable()
                    ->preload()
                    ->nullable()
                    ->visible(fn (Get $get): bool => $get('type') === 'category'),
                Forms\Components\Select::make('tag_id')
                    ->relationship('tag', 'name')
                    ->searchable()
                    ->preload()
                    ->nullable()
                    ->visible(fn (Get $get): bool => $get('type') === 'tag'),
                Forms\Components\Select::make('page_id')
                    ->relationship('page', 'title')
                    ->searchable()
                    ->preload()
                    ->nullable()
                    ->visible(fn (Get $get): bool => $get('type') === 'page'),
                Forms\Components\TextInput::make('custom_url')
                    ->label('URL Kustom')
                    ->maxLength(500)
                    ->nullable()
                    ->visible(fn (Get $get): bool => $get('type') === 'custom')
                    ->required(fn (Get $get): bool => $get('type') === 'custom')
                    ->rule(fn (): Closure => function (string $attribute, mixed $value, Closure $fail): void {
                        if ($value !== null && $value !== '' && ! MenuItem::isValidCustomUrl((string) $value)) {
                            $fail('URL kustom tidak valid. Hanya http(s):// atau path relatif / yang diizinkan.');
                        }
                    }),
                Forms\Components\Select::make('parent_id')
                    ->label('Induk')
                    ->options(fn (?MenuItem $record, Get $get): array => MenuItem::query()
                        ->where('location', (string) $get('location'))
                        ->whereNull('parent_id')
                        ->when($record !== null, fn (Builder $query) => $query->whereKeyNot($record->getKey()))
                        ->orderBy('sort_order')
                        ->pluck('label', 'id')
                        ->all())
                    ->searchable()
                    ->nullable(),
                Forms\Components\TextInput::make('icon')
                    ->maxLength(50)
                    ->nullable()
                    ->helperText('Kunci ikon, mis. instagram, facebook, x.'),
                Forms\Components\Toggle::make('open_in_new_tab')
                    ->label('Buka di Tab Baru')
                    ->default(false),
                Forms\Components\TextInput::make('sort_order')
                    ->numeric()
                    ->default(0),
                Forms\Components\Toggle::make('is_active')
                    ->default(true),
            ]);
    }

    public static function table(Table $table): Table
    {
        return $table
            ->columns([
                Tables\Columns\TextColumn::make('label')
                    ->searchable()
                    ->sortable(),
                Tables\Columns\TextColumn::make('location')
                    ->badge()
                    ->color(fn (string $state): string => match ($state) {
                        'header' => 'primary',
                        'ecosystem' => 'success',
                        'footer' => 'warning',
                        'social' => 'info',
                        default => 'gray',
                    })
                    ->formatStateUsing(fn (string $state): string => Str::headline($state)),
                Tables\Columns\TextColumn::make('type')
                    ->badge()
                    ->color('gray')
                    ->formatStateUsing(fn (string $state): string => Str::headline($state)),
                Tables\Columns\TextColumn::make('parent.label')
                    ->label('Induk')
                    ->placeholder('—'),
                Tables\Columns\TextColumn::make('sort_order')
                    ->numeric()
                    ->sortable(),
                Tables\Columns\ToggleColumn::make('is_active'),
            ])
            ->defaultSort('sort_order')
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
            'index' => Pages\ListMenuItems::route('/'),
            'create' => Pages\CreateMenuItem::route('/create'),
            'edit' => Pages\EditMenuItem::route('/{record}/edit'),
        ];
    }

    /**
     * @return array<string, string>
     */
    private static function locationOptions(): array
    {
        return collect(MenuItem::LOCATIONS)
            ->mapWithKeys(fn (string $location): array => [$location => Str::headline($location)])
            ->all();
    }

    /**
     * @return array<string, string>
     */
    private static function typeOptions(): array
    {
        return collect(MenuItem::TYPES)
            ->mapWithKeys(fn (string $type): array => [$type => Str::headline($type)])
            ->all();
    }
}
