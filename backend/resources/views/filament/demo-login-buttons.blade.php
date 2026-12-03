@php
    use App\Support\DemoAuth;
@endphp

@if (DemoAuth::isEnabled())
    @php($demoAccounts = DemoAuth::accounts())
    @if ($demoAccounts !== [])
        <div class="demo-login-buttons" style="margin-top: 1.5rem;">
            <p style="text-align: center; font-size: 0.875rem; color: #6b7280; margin-bottom: 0.75rem;">
                Demo login (non-production only):
            </p>
            <div style="display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap;">
                @foreach ($demoAccounts as $role => $account)
                    <form method="POST" action="{{ route('admin.demo-login') }}" style="display: inline;">
                        @csrf
                        <input type="hidden" name="role" value="{{ $role }}">
                        <button type="submit" class="demo-login-button" data-role="{{ $role }}"
                            style="padding: 0.5rem 1rem; border-radius: 0.375rem; border: 1px solid #d1d5db; background: #f9fafb; cursor: pointer; font-size: 0.875rem;">
                            Login sebagai {{ ucfirst($role) }}
                        </button>
                    </form>
                @endforeach
            </div>
        </div>
    @endif
@endif
