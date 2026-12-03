<?php

namespace App\Filament\Resources\MenuItemResource\Pages;

use App\Filament\Resources\MenuItemResource;
use Filament\Actions;
use Filament\Resources\Pages\ListRecords;
use Filament\Resources\Pages\ListRecords\Tab;
use Illuminate\Database\Eloquent\Builder;

class ListMenuItems extends ListRecords
{
    protected static string $resource = MenuItemResource::class;

    protected function getHeaderActions(): array
    {
        return [
            Actions\CreateAction::make(),
        ];
    }

    /**
     * @return array<string, Tab>
     */
    public function getTabs(): array
    {
        return [
            'all' => Tab::make('Semua'),
            'header' => Tab::make('Header')
                ->modifyQueryUsing(fn (Builder $query) => $query->where('location', 'header')),
            'ecosystem' => Tab::make('Ecosystem')
                ->modifyQueryUsing(fn (Builder $query) => $query->where('location', 'ecosystem')),
            'footer' => Tab::make('Footer')
                ->modifyQueryUsing(fn (Builder $query) => $query->where('location', 'footer')),
            'social' => Tab::make('Social')
                ->modifyQueryUsing(fn (Builder $query) => $query->where('location', 'social')),
        ];
    }
}
