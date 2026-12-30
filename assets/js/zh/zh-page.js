(function () {
      function paintZhAuth(user, profile) {
        var pill = document.getElementById('zh-auth-pill');
        var dot = document.getElementById('zh-auth-dot');
        var label = document.getElementById('zh-auth-label');
        if (!pill || !dot || !label) return;

        if (!user) {
          dot.className = 'w-2 h-2 rounded-full bg-slate-400 shrink-0';
          label.textContent = 'Đăng nhập';
          return;
        }
        if (profile && profile.role === 'admin') {
          dot.className = 'w-2 h-2 rounded-full bg-amber-400 shrink-0';
          label.textContent = 'ADMIN';
          return;
        }
        dot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
        label.textContent = (profile && profile.display_name) || user.name || String(user.email || '').split('@')[0];
      }

      async function syncZhAuth() {
        var client = window.NeonClient;
        if (!client) return;
        try {
          var sess = await client.refreshSession();
          paintZhAuth((sess && sess.user) || client.getUser(), client.getProfile());
        } catch (_) {
          paintZhAuth(client.getUser(), client.getProfile());
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', syncZhAuth, { once: true });
      } else {
        syncZhAuth();
      }
    })();
