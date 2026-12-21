<?php

namespace Tests\Feature;

use Tests\TestCase;

class SwaggerDocumentationTest extends TestCase
{
    public function test_swagger_ui_and_openapi_spec_are_accessible_when_enabled(): void
    {
        config(['swagger.enabled' => true]);

        $uiResponse = $this->get('/api/documentation');
        $uiResponse->assertOk();
        $uiResponse->assertSee('SwaggerUIBundle', false);
        $uiResponse->assertSee('/api/documentation/openapi.json', false);

        $specResponse = $this->getJson('/api/documentation/openapi.json');
        $specResponse->assertOk();
        $specResponse->assertJsonPath('openapi', '3.1.0');
        $specResponse->assertJsonPath('info.title', 'Lampung Geh News API');
        $specResponse->assertJsonStructure([
            'openapi',
            'info',
            'servers',
            'paths' => ['/home', '/articles'],
            'components' => ['schemas', 'securitySchemes'],
        ]);

        $redirectResponse = $this->get('/swagger');
        $redirectResponse->assertRedirect('/api/documentation');
    }

    public function test_swagger_endpoints_return_404_when_disabled(): void
    {
        config(['swagger.enabled' => false]);

        $this->get('/api/documentation')->assertNotFound();
        $this->getJson('/api/documentation/openapi.json')->assertNotFound();
    }
}
