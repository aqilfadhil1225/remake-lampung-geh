@php
    use App\Support\DemoAuth;
@endphp

@if (DemoAuth::isEnabled())
    <div class="demo-login-buttons" style="margin-top: 1.5rem;">
        <p style="text-align: center; font-size: 0.875rem; color: #6b7280; margin-bottom: 0.75rem;">
            Demo login (local/testing only):
        </p>
        @if ($errors->has('demo_login'))
            <div class="demo-login-error" role="alert"
                style="margin-bottom: 0.75rem; padding: 0.5rem 0.75rem; border-radius: 0.375rem; border: 1px solid #fca5a5; background: #fef2f2; color: #b91c1c; font-size: 0.8125rem; text-align: center;">
                {{ $errors->first('demo_login') }}
            </div>
        @endif
        <div style="display: flex; gap: 0.5rem; justify-content: center; flex-wrap: wrap;">
            @foreach (DemoAuth::ROLES as $role)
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
