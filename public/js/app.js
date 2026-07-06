// ---------- State ----------
const state = {
  user: JSON.parse(localStorage.getItem('blog_user') || 'null'),
  token: localStorage.getItem('blog_token') || null
};

const app = document.getElementById('app');
const navLinks = document.getElementById('nav-links');

// ---------- API helper ----------
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;

  const res = await fetch(`/api${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Something went wrong');
  return data;
}

function setSession(user, token) {
  state.user = user;
  state.token = token;
  localStorage.setItem('blog_user', JSON.stringify(user));
  localStorage.setItem('blog_token', token);
  renderNav();
}

function clearSession() {
  state.user = null;
  state.token = null;
  localStorage.removeItem('blog_user');
  localStorage.removeItem('blog_token');
  renderNav();
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// ---------- Nav ----------
function renderNav() {
  if (state.user) {
    navLinks.innerHTML = `
      <a href="#/new">Write</a>
      <a href="#/my-posts">My posts</a>
      <span class="nav-user">Hi, ${escapeHtml(state.user.username)}</span>
      <button id="logout-btn">Log out</button>
    `;
    document.getElementById('logout-btn').onclick = async () => {
      try { await api('/auth/logout', { method: 'POST' }); } catch (e) {}
      clearSession();
      navigate('/');
    };
  } else {
    navLinks.innerHTML = `
      <a href="#/login">Log in</a>
      <a href="#/register" class="btn small">Sign up</a>
    `;
  }
}

// ---------- Router ----------
const routes = {
  '/': renderHome,
  '/login': renderLogin,
  '/register': renderRegister,
  '/new': renderEditor,
  '/my-posts': renderMyPosts
};

function navigate(path) {
  window.location.hash = `#${path}`;
}

function router() {
  const hash = window.location.hash.slice(1) || '/';
  const editMatch = hash.match(/^\/edit\/([a-f0-9]+)$/);
  const postMatch = hash.match(/^\/post\/([a-f0-9]+)$/);

  window.scrollTo(0, 0);

  if (editMatch) return renderEditor(editMatch[1]);
  if (postMatch) return renderPostDetail(postMatch[1]);

  const handler = routes[hash];
  if (handler) return handler();
  app.innerHTML = `<div class="empty-state"><h2>Page not found</h2><a href="#/">Go home</a></div>`;
}

window.addEventListener('hashchange', router);
window.addEventListener('DOMContentLoaded', () => {
  renderNav();
  router();
});

// ---------- Views ----------

async function renderHome() {
  app.innerHTML = `
    <div class="top-row">
      <div>
        <div class="page-title">Latest posts</div>
        <div class="subtitle">Fresh writing from the Inkwell community</div>
      </div>
      <div class="search-wrap">
        <input class="search-input" id="search-input" placeholder="Search titles..." />
      </div>
    </div>
    <div class="loading-state" id="posts-list">Loading posts...</div>
  `;

  const load = async (search = '') => {
    try {
      const { posts } = await api(`/posts${search ? `?search=${encodeURIComponent(search)}` : ''}`);
      renderPostsList(posts, document.getElementById('posts-list'));
    } catch (err) {
      document.getElementById('posts-list').innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
    }
  };

  let debounceTimer;
  document.getElementById('search-input').addEventListener('input', e => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => load(e.target.value), 300);
  });

  load();
}

function renderPostsList(posts, container) {
  if (!posts.length) {
    container.innerHTML = `<div class="empty-state">No posts yet. Be the first to <a href="#/new">write one</a>.</div>`;
    return;
  }
  container.innerHTML = posts.map(postCardHtml).join('');
  posts.forEach(p => {
    const likeBtn = document.getElementById(`like-${p._id}`);
    if (likeBtn) likeBtn.onclick = () => handleLike(p._id, likeBtn);
  });
}

function postCardHtml(p) {
  const excerpt = p.content.length > 220 ? `${p.content.slice(0, 220)}...` : p.content;
  const liked = state.user && p.likes && p.likes.includes(state.user._id);
  return `
    <article class="post-card">
      <h2><a href="#/post/${p._id}">${escapeHtml(p.title)}</a></h2>
      <div class="post-meta">by ${escapeHtml(p.authorName)} <span>/</span> ${timeAgo(p.createdAt)}</div>
      <div class="post-excerpt">${escapeHtml(excerpt)}</div>
      <div class="tag-row">${(p.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
      <div class="post-actions">
        <button class="like-btn ${liked ? 'liked' : ''}" id="like-${p._id}">Like ${p.likes ? p.likes.length : 0}</button>
        <a class="comment-link" href="#/post/${p._id}">${p.comments ? p.comments.length : 0} comments</a>
      </div>
    </article>
  `;
}

async function handleLike(postId, btn) {
  if (!state.user) return navigate('/login');
  try {
    const { likeCount, liked } = await api(`/posts/${postId}/like`, { method: 'POST' });
    btn.textContent = `Like ${likeCount}`;
    btn.classList.toggle('liked', liked);
  } catch (err) {
    alert(err.message);
  }
}

function renderLogin() {
  app.innerHTML = `
    <div class="form-box">
      <h1>Welcome back</h1>
      <form id="login-form">
        <div class="field"><label>Email</label><input type="email" name="email" required /></div>
        <div class="field"><label>Password</label><input type="password" name="password" required /></div>
        <button class="btn" type="submit">Log in</button>
        <div id="login-error" class="error-msg"></div>
      </form>
      <div class="switch-link">No account? <a href="#/register">Sign up</a></div>
    </div>
  `;
  document.getElementById('login-form').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const { user, token } = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: fd.get('email'), password: fd.get('password') })
      });
      setSession(user, token);
      navigate('/');
    } catch (err) {
      document.getElementById('login-error').textContent = err.message;
    }
  });
}

function renderRegister() {
  app.innerHTML = `
    <div class="form-box">
      <h1>Create your account</h1>
      <form id="register-form">
        <div class="field"><label>Username</label><input name="username" minlength="3" required /></div>
        <div class="field"><label>Email</label><input type="email" name="email" required /></div>
        <div class="field"><label>Password (min 6 chars)</label><input type="password" name="password" minlength="6" required /></div>
        <button class="btn" type="submit">Sign up</button>
        <div id="register-error" class="error-msg"></div>
      </form>
      <div class="switch-link">Already have an account? <a href="#/login">Log in</a></div>
    </div>
  `;
  document.getElementById('register-form').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      const { user, token } = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username: fd.get('username'),
          email: fd.get('email'),
          password: fd.get('password')
        })
      });
      setSession(user, token);
      navigate('/');
    } catch (err) {
      document.getElementById('register-error').textContent = err.message;
    }
  });
}

async function renderEditor(editId = null) {
  if (!state.user) return navigate('/login');

  let existing = null;
  if (editId) {
    try {
      const { post } = await api(`/posts/${editId}`);
      if (post.author !== state.user._id) {
        app.innerHTML = `<div class="empty-state">You can only edit your own posts.</div>`;
        return;
      }
      existing = post;
    } catch (err) {
      app.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
      return;
    }
  }

  app.innerHTML = `
    <div class="editor">
      <div class="page-title">${existing ? 'Edit post' : 'Write a new post'}</div>
      <form id="post-form">
        <div class="field">
          <label>Title</label>
          <input name="title" required maxlength="150" value="${existing ? escapeHtml(existing.title) : ''}" />
        </div>
        <div class="field">
          <label>Content</label>
          <textarea id="content-input" name="content" required>${existing ? escapeHtml(existing.content) : ''}</textarea>
        </div>
        <div class="field">
          <label>Tags (comma-separated)</label>
          <input name="tags" value="${existing ? escapeHtml((existing.tags || []).join(', ')) : ''}" />
        </div>
        <button class="btn" type="submit">${existing ? 'Save changes' : 'Publish'}</button>
        <div id="post-error" class="error-msg"></div>
      </form>
    </div>
  `;

  document.getElementById('post-form').addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const payload = {
      title: fd.get('title'),
      content: fd.get('content'),
      tags: fd.get('tags')
    };
    try {
      if (existing) {
        await api(`/posts/${existing._id}`, { method: 'PUT', body: JSON.stringify(payload) });
        navigate(`/post/${existing._id}`);
      } else {
        const { post } = await api('/posts', { method: 'POST', body: JSON.stringify(payload) });
        navigate(`/post/${post._id}`);
      }
    } catch (err) {
      document.getElementById('post-error').textContent = err.message;
    }
  });
}

async function renderMyPosts() {
  if (!state.user) return navigate('/login');
  app.innerHTML = `
    <div class="top-row">
      <div>
        <div class="page-title">My posts</div>
        <div class="subtitle">Everything you have drafted and published in one place.</div>
      </div>
    </div>
    <div class="loading-state" id="my-posts-list">Loading posts...</div>
  `;
  try {
    const { posts } = await api(`/posts?author=${encodeURIComponent(state.user.username)}`);
    renderPostsList(posts, document.getElementById('my-posts-list'));
  } catch (err) {
    document.getElementById('my-posts-list').innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
  }
}

async function renderPostDetail(id) {
  app.innerHTML = `<div class="loading-state">Loading post...</div>`;
  let post;
  try {
    const data = await api(`/posts/${id}`);
    post = data.post;
  } catch (err) {
    app.innerHTML = `<div class="error-msg">${escapeHtml(err.message)}</div>`;
    return;
  }

  const isOwner = state.user && post.author === state.user._id;
  const liked = state.user && post.likes.includes(state.user._id);

  app.innerHTML = `
    <article class="post-detail">
      <h1>${escapeHtml(post.title)}</h1>
      <div class="post-meta">by ${escapeHtml(post.authorName)} <span>/</span> ${timeAgo(post.createdAt)}</div>
      <div class="tag-row">${(post.tags || []).map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('')}</div>
      <div class="post-body">${escapeHtml(post.content)}</div>
      <div class="post-actions">
        <button class="like-btn ${liked ? 'liked' : ''}" id="detail-like-btn">Like ${post.likes.length}</button>
        ${isOwner ? `
          <a class="btn small secondary" href="#/edit/${post._id}">Edit</a>
          <button class="btn small danger" id="delete-btn">Delete</button>
        ` : ''}
      </div>

      <h3 class="comments-title">Comments (${post.comments.length})</h3>
      <div id="comments-list">
        ${post.comments.map(c => commentHtml(c, post)).join('') || '<div class="subtitle">No comments yet.</div>'}
      </div>

      ${state.user ? `
        <form class="comment-form" id="comment-form">
          <input name="text" placeholder="Add a comment..." required maxlength="500" />
          <button class="btn small" type="submit">Post</button>
        </form>
      ` : `<div class="subtitle"><a href="#/login">Log in</a> to comment.</div>`}
    </article>
  `;

  document.getElementById('detail-like-btn').onclick = async () => {
    if (!state.user) return navigate('/login');
    try {
      const { likeCount, liked } = await api(`/posts/${post._id}/like`, { method: 'POST' });
      document.getElementById('detail-like-btn').textContent = `Like ${likeCount}`;
      document.getElementById('detail-like-btn').classList.toggle('liked', liked);
    } catch (err) { alert(err.message); }
  };

  if (isOwner) {
    document.getElementById('delete-btn').onclick = async () => {
      if (!confirm('Delete this post? This cannot be undone.')) return;
      try {
        await api(`/posts/${post._id}`, { method: 'DELETE' });
        navigate('/');
      } catch (err) { alert(err.message); }
    };
  }

  if (state.user) {
    document.getElementById('comment-form').addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      try {
        const { comments } = await api(`/posts/${post._id}/comments`, {
          method: 'POST',
          body: JSON.stringify({ text: fd.get('text') })
        });
        post.comments = comments;
        renderPostDetail(post._id);
      } catch (err) { alert(err.message); }
    });
  }
}

function commentHtml(c, post) {
  const canDelete = state.user && (c.author === state.user._id || post.author === state.user._id);
  return `
    <div class="comment" data-comment-id="${c._id}">
      <div class="comment-meta">
        <strong>${escapeHtml(c.authorName)}</strong> / ${timeAgo(c.createdAt)}
        ${canDelete ? `<button class="del-comment" data-id="${c._id}">delete</button>` : ''}
      </div>
      <div>${escapeHtml(c.text)}</div>
    </div>
  `;
}

document.addEventListener('click', async e => {
  if (e.target.classList.contains('del-comment')) {
    const commentId = e.target.dataset.id;
    const postId = window.location.hash.match(/^#\/post\/([a-f0-9]+)$/)?.[1];
    if (!postId || !confirm('Delete this comment?')) return;
    try {
      await api(`/posts/${postId}/comments/${commentId}`, { method: 'DELETE' });
      renderPostDetail(postId);
    } catch (err) { alert(err.message); }
  }
});
