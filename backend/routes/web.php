<?php

use App\Http\Controllers\Admin\DemoQuickLoginController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::post('/admin/demo-login', [DemoQuickLoginController::class, 'store'])
    ->middleware('throttle:30,1')
    ->name('admin.demo-login');
