<?php

use App\Http\Controllers\Admin\DemoQuickLoginController;
use App\Http\Controllers\SwaggerController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::post('/admin/demo-login', [DemoQuickLoginController::class, 'store'])
    ->middleware('throttle:30,1')
    ->name('admin.demo-login');

Route::get('/api/documentation', [SwaggerController::class, 'index'])->name('swagger.index');
Route::get('/api/documentation/openapi.json', [SwaggerController::class, 'spec'])->name('swagger.spec');
Route::redirect('/swagger', '/api/documentation');
