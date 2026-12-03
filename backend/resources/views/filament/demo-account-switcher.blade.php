@php
    use App\Support\DemoAuth;
@endphp

@if (DemoAuth::isEnabled())
    @php($demoAccounts = DemoAuth::accounts())
    @if ($demoAccounts !== [])
        <div class="demo-account-switcher" style="padding: 0.5rem 1rem; border-bottom: 1px solid #e5e7eb;">
            <p style="font-size: 0.75rem; color: #6b7280; margin-bottom: 0.375rem;">Switch demo account:</p>
            <div style="display: flex; gap: 0.375rem; flex-wrap: wrap;">
                @foreach ($demoAccounts as $role => $account)
                    <form method="POST" action="{{ route('admin.demo-login') }}" style="display: inline;">
                        @csrf
                        <input type="hidden" name="role" value="{{ $role }}">
                        <button type="submit" class="demo-switch-button" data-role="{{ $role }}"
                            style="padding: 0.25rem 0.5rem; border-radius: 0.25rem; border: 1px solid #d1d5db; background: #fff; cursor: pointer; font-size: 0.75rem;">
                            {{ ucfirst($role) }}
                        </button>
                    </form>
                @endforeach
            </div>
        </div>
    @endif
@endif
