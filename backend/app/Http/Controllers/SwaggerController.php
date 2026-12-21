<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\File;

class SwaggerController extends Controller
{
    public function index(): Response
    {
        abort_unless((bool) config('swagger.enabled'), 404);

        return response()->view('swagger.index', [
            'title' => 'Lampung Geh News API — Swagger UI',
            'specUrl' => route('swagger.spec'),
        ]);
    }

    public function spec(Request $request): JsonResponse
    {
        abort_unless((bool) config('swagger.enabled'), 404);

        $specPath = (string) config('swagger.spec_path');
        abort_unless(File::exists($specPath), 404, 'OpenAPI specification file not found.');

        $decoded = json_decode(File::get($specPath), true);
        abort_unless(is_array($decoded), 500, 'Invalid OpenAPI specification JSON.');

        $currentServerUrl = rtrim($request->getSchemeAndHttpHost(), '/').'/api/v1';
        $servers = is_array($decoded['servers'] ?? null) ? $decoded['servers'] : [];

        $hasCurrentServer = collect($servers)->contains(
            fn (mixed $server): bool => is_array($server) && ($server['url'] ?? null) === $currentServerUrl
        );

        if (! $hasCurrentServer) {
            array_unshift($servers, [
                'url' => $currentServerUrl,
                'description' => 'Current Server',
            ]);
        } else {
            usort($servers, function (mixed $a, mixed $b) use ($currentServerUrl): int {
                $aMatch = is_array($a) && ($a['url'] ?? null) === $currentServerUrl;
                $bMatch = is_array($b) && ($b['url'] ?? null) === $currentServerUrl;

                return $bMatch <=> $aMatch;
            });
        }

        $decoded['servers'] = array_values($servers);

        return response()->json($decoded, 200, [], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    }
}
