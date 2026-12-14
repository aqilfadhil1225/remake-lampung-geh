@php
    use App\Support\DemoAuth;
@endphp

@if (DemoAuth::isEnabled())
    @php($demoAccounts = DemoAuth::accounts())
    @if ($demoAccounts !== [])
        <div class="demo-login-buttons" style="margin-top: 1.75rem; padding-top: 1.25rem; border-top: 2px solid #d6d6d6;">
            <style>
                .lg-demo-title {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    margin-bottom: 0.75rem;
                    font-size: 0.75rem;
                    font-weight: 800;
                    letter-spacing: 0.08em;
                    text-transform: uppercase;
                    color: #1a1a1a;
                }
                .lg-demo-badge {
                    padding: 0.15rem 0.5rem;
                    border-radius: 0.25rem;
                    background-color: #333289;
                    color: #ffffff;
                    font-size: 0.6875rem;
                    font-weight: 800;
                }
                .lg-demo-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
                    gap: 0.625rem;
                }
                .demo-login-button {
                    width: 100%;
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    padding: 0.55rem 0.85rem;
                    border-radius: 0.375rem;
                    border: 2px solid #272727;
                    background-color: #f3f3f3;
                    color: #1a1a1a;
                    cursor: pointer;
                    font-size: 0.8125rem;
                    font-weight: 800;
                    transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
                }
                .demo-login-button:hover {
                    background-color: #333289;
                    border-color: #333289;
                    color: #ffffff;
                }
                .demo-login-button:focus-visible {
                    outline: 3px solid #f72210;
                    outline-offset: 2px;
                }
            </style>

            <div class="lg-demo-title">
                <span>Akses Cepat Demo</span>
                <span class="lg-demo-badge">Non-Production</span>
            </div>

            <div class="lg-demo-grid">
                @foreach ($demoAccounts as $role => $account)
                    <form method="POST" action="{{ route('admin.demo-login') }}" style="margin: 0;">
                        @csrf
                        <input type="hidden" name="role" value="{{ $role }}">
                        <button type="submit" class="demo-login-button" data-role="{{ $role }}">
                            {{ ucfirst($role) }}
                        </button>
                    </form>
                @endforeach
            </div>
        </div>
    @endif
@endif
