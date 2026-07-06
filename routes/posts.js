const express = require('express');
const Post = require('../models/Post');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/posts - list all posts (newest first), optional ?author=username, ?search=text
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { author, search } = req.query;
    const filter = {};
    if (author) filter.authorName = author;
    if (search) filter.title = { $regex: search, $options: 'i' };

    const posts = await Post.find(filter).sort({ createdAt: -1 });
    res.json({ posts });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch posts.', error: err.message });
  }
});

// GET /api/posts/:id - single post
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    res.json({ post });
  } catch (err) {
    res.status(400).json({ message: 'Invalid post id.' });
  }
});

// POST /api/posts - create post
router.post('/', requireAuth, async (req, res) => {
  try {
    const { title, content, tags } = req.body;
    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required.' });
    }
    const post = await Post.create({
      title,
      content,
      author: req.user.id,
      authorName: req.user.username,
      tags: Array.isArray(tags) ? tags : (tags ? tags.split(',').map(t => t.trim()).filter(Boolean) : [])
    });
    res.status(201).json({ post });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create post.', error: err.message });
  }
});

// PUT /api/posts/:id - edit post (only author)
router.put('/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only edit your own posts.' });
    }
    const { title, content, tags } = req.body;
    if (title) post.title = title;
    if (content) post.content = content;
    if (tags) post.tags = Array.isArray(tags) ? tags : tags.split(',').map(t => t.trim()).filter(Boolean);
    await post.save();
    res.json({ post });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update post.', error: err.message });
  }
});

// DELETE /api/posts/:id - delete post (only author)
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });
    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You can only delete your own posts.' });
    }
    await post.deleteOne();
    res.json({ message: 'Post deleted.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete post.', error: err.message });
  }
});

// POST /api/posts/:id/like - toggle like
router.post('/:id/like', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const userId = req.user.id;
    const alreadyLiked = post.likes.some(id => id.toString() === userId);

    if (alreadyLiked) {
      post.likes = post.likes.filter(id => id.toString() !== userId);
    } else {
      post.likes.push(userId);
    }
    await post.save();
    res.json({ likeCount: post.likes.length, liked: !alreadyLiked });
  } catch (err) {
    res.status(500).json({ message: 'Failed to toggle like.', error: err.message });
  }
});

// POST /api/posts/:id/comments - add comment
router.post('/:id/comments', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Comment text is required.' });
    }
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    post.comments.push({
      author: req.user.id,
      authorName: req.user.username,
      text: text.trim()
    });
    await post.save();
    res.status(201).json({ comments: post.comments });
  } catch (err) {
    res.status(500).json({ message: 'Failed to add comment.', error: err.message });
  }
});

// DELETE /api/posts/:id/comments/:commentId - delete own comment
router.delete('/:id/comments/:commentId', requireAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found.' });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found.' });

    const isCommentAuthor = comment.author.toString() === req.user.id;
    const isPostAuthor = post.author.toString() === req.user.id;
    if (!isCommentAuthor && !isPostAuthor) {
      return res.status(403).json({ message: 'You can only delete your own comments.' });
    }

    comment.deleteOne();
    await post.save();
    res.json({ comments: post.comments });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete comment.', error: err.message });
  }
});

module.exports = router;
