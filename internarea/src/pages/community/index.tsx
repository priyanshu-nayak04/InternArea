import React, { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { selectuser } from "@/Feature/Userslice";
import { API_BASE_URL } from "@/utils/api";
import { toast } from "react-toastify";
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  Flag,
  UserPlus,
  Bell,
  Trash2,
  Edit3,
  Send,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

export default function CommunityPage() {
  const user = useSelector(selectuser);
  const { t } = useLanguage();
  const [posts, setPosts] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [friendRequests, setFriendRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [content, setContent] = useState("");
  const [mediaType, setMediaType] = useState<"none" | "image" | "video">("none");
  const [mediaUrl, setMediaUrl] = useState("");
  const [privacy, setPrivacy] = useState<"public" | "friends">("public");
  const [hashtagFilter, setHashtagFilter] = useState("");
  const [commentText, setCommentText] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [loading, setLoading] = useState(false);

  const loadData = async () => {
    try {
      const [feedRes, usersRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/community/feed`, {
          params: { uid: user?.uid, hashtag: hashtagFilter || undefined },
        }),
        axios.get(`${API_BASE_URL}/community/users`),
      ]);
      setPosts(feedRes.data);
      setUsers(usersRes.data);

      if (user?.uid) {
        const [frRes, notifRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/community/friends/requests/${user.uid}`),
          axios.get(`${API_BASE_URL}/community/notifications/${user.uid}`),
        ]);
        setFriendRequests(frRes.data);
        setNotifications(notifRes.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, [user?.uid, hashtagFilter]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return toast.error("Please log in to post.");
    setLoading(true);
    try {
      await axios.post(`${API_BASE_URL}/community/posts`, {
        uid: user.uid,
        content,
        mediaType,
        mediaUrl,
        privacy,
      });
      setContent("");
      setMediaUrl("");
      setMediaType("none");
      toast.success("Post published!");
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to create post");
    } finally {
      setLoading(false);
    }
  };

  const handleLike = async (postId: string) => {
    if (!user?.uid) return toast.error("Please log in");
    await axios.post(`${API_BASE_URL}/community/posts/${postId}/like`, {
      uid: user.uid,
      name: user.name,
    });
    loadData();
  };

  const handleComment = async (postId: string) => {
    if (!user?.uid) return toast.error("Please log in");
    const text = commentText[postId];
    if (!text?.trim()) return;
    await axios.post(`${API_BASE_URL}/community/posts/${postId}/comment`, {
      uid: user.uid,
      name: user.name,
      text,
    });
    setCommentText((prev) => ({ ...prev, [postId]: "" }));
    loadData();
  };

  const handleShare = async (postId: string) => {
    await axios.post(`${API_BASE_URL}/community/posts/${postId}/share`, {
      uid: user?.uid,
      name: user?.name,
    });
    toast.success("Post shared!");
    loadData();
  };

  const handleSave = async (postId: string) => {
    if (!user?.uid) return toast.error("Please log in");
    await axios.post(`${API_BASE_URL}/community/posts/${postId}/save`, { uid: user.uid });
    toast.success("Saved status updated");
    loadData();
  };

  const handleReport = async (postId: string) => {
    if (!user?.uid) return toast.error("Please log in");
    await axios.post(`${API_BASE_URL}/community/posts/${postId}/report`, {
      uid: user.uid,
      reason: "Inappropriate content",
    });
    toast.info("Post reported for moderation");
  };

  const handleDelete = async (postId: string) => {
    try {
      await axios.delete(`${API_BASE_URL}/community/posts/${postId}`, {
        params: { uid: user?.uid },
      });
      toast.success("Post deleted");
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Cannot delete post");
    }
  };

  const handleEditSave = async (postId: string) => {
    try {
      await axios.put(`${API_BASE_URL}/community/posts/${postId}`, {
        uid: user?.uid,
        content: editContent,
      });
      setEditingId(null);
      toast.success("Post updated");
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Cannot edit post");
    }
  };

  const sendFriendRequest = async (toUid: string) => {
    if (!user?.uid) return toast.error("Please log in");
    try {
      await axios.post(`${API_BASE_URL}/community/friends/request`, {
        fromUid: user.uid,
        toUid,
        fromName: user.name,
      });
      toast.success("Friend request sent!");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to send request");
    }
  };

  const respondFriendRequest = async (requestId: string, action: "accept" | "reject") => {
    await axios.post(`${API_BASE_URL}/community/friends/respond`, { requestId, action });
    toast.success(`Friend request ${action}ed`);
    loadData();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 text-gray-900">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">{t("community")} — internsurf</h1>
        {hashtagFilter && (
          <button
            onClick={() => setHashtagFilter("")}
            className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700"
          >
            #{hashtagFilter} ✕
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main Feed */}
        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleCreatePost} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 font-semibold text-gray-800">{t("createPost")}</h2>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={t("postPlaceholder")}
              rows={3}
              className="w-full rounded-lg border border-gray-300 p-3 text-sm focus:border-blue-500 focus:outline-none"
            />
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <select
                value={mediaType}
                onChange={(e) => setMediaType(e.target.value as any)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              >
                <option value="none">Text Only</option>
                <option value="image">Image URL</option>
                <option value="video">Video URL</option>
              </select>
              {mediaType !== "none" && (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <input
                    type="url"
                    value={mediaUrl.startsWith("data:") ? "" : mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    placeholder={`Paste ${mediaType} URL or upload file...`}
                    className="flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="file"
                    accept={mediaType === "image" ? "image/*" : "video/*"}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        toast.error("File size must be under 5 MB");
                        return;
                      }
                      const reader = new FileReader();
                      reader.onload = () => setMediaUrl(String(reader.result || ""));
                      reader.readAsDataURL(file);
                    }}
                    className="text-xs text-gray-600"
                  />
                </div>
              )}
              <select
                value={privacy}
                onChange={(e) => setPrivacy(e.target.value as any)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm"
              >
                <option value="public">Public</option>
                <option value="friends">Friends Only</option>
              </select>
              <button
                type="submit"
                disabled={loading}
                className="ml-auto rounded-lg bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Posting..." : "Post"}
              </button>
            </div>
          </form>

          {posts.map((post) => (
            <div key={post._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-gray-900">
                    {post.authorName}{" "}
                    <span className="text-xs font-normal text-gray-500">@{post.authorUsername}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(post.createdAt).toLocaleString()} · {post.privacy} · {post.friendCountAtPost} friends
                  </div>
                </div>
                {user?.uid === post.authorUid && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingId(post._id);
                        setEditContent(post.content);
                      }}
                      className="text-gray-500 hover:text-blue-600"
                      title="Edit"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(post._id)}
                      className="text-gray-500 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              {editingId === post._id ? (
                <div className="mt-3 flex gap-2">
                  <input
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="flex-1 rounded border px-2 py-1 text-sm"
                  />
                  <button
                    onClick={() => handleEditSave(post._id)}
                    className="rounded bg-blue-600 px-3 py-1 text-xs text-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <p className="mt-3 whitespace-pre-wrap text-sm text-gray-800">{post.content}</p>
              )}

              {post.hashtags?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {post.hashtags.map((tag: string) => (
                    <button
                      key={tag}
                      onClick={() => setHashtagFilter(tag)}
                      className="text-xs font-medium text-blue-600 hover:underline"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}

              {post.mediaType === "image" && post.mediaUrl && (
                <img src={post.mediaUrl} alt="Post media" className="mt-3 max-h-80 w-full rounded-lg object-cover" />
              )}
              {post.mediaType === "video" && post.mediaUrl && (
                <video src={post.mediaUrl} controls className="mt-3 max-h-80 w-full rounded-lg" />
              )}

              <div className="mt-4 flex items-center gap-5 border-t border-gray-100 pt-3 text-sm text-gray-600">
                <button onClick={() => handleLike(post._id)} className="flex items-center gap-1 hover:text-red-600">
                  <Heart className="h-4 w-4" /> {post.likes?.length || 0}
                </button>
                <span className="flex items-center gap-1">
                  <MessageCircle className="h-4 w-4" /> {post.comments?.length || 0}
                </span>
                <button onClick={() => handleShare(post._id)} className="flex items-center gap-1 hover:text-blue-600">
                  <Share2 className="h-4 w-4" /> {post.shares || 0}
                </button>
                <span className="text-xs text-gray-400">{post.views || 0} views</span>
                <button onClick={() => handleSave(post._id)} className="flex items-center gap-1 hover:text-amber-600">
                  <Bookmark className="h-4 w-4" />
                </button>
                <button onClick={() => handleReport(post._id)} className="ml-auto flex items-center gap-1 hover:text-red-600">
                  <Flag className="h-4 w-4" />
                </button>
              </div>

              {/* Comments */}
              <div className="mt-3 space-y-2">
                {post.comments?.map((c: any, idx: number) => (
                  <div key={idx} className="rounded-lg bg-gray-50 px-3 py-1.5 text-xs">
                    <span className="font-semibold">{c.name}: </span>
                    <span>{c.text}</span>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    value={commentText[post._id] || ""}
                    onChange={(e) => setCommentText((p) => ({ ...p, [post._id]: e.target.value }))}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-lg border border-gray-200 px-3 py-1 text-xs"
                  />
                  <button
                    onClick={() => handleComment(post._id)}
                    className="rounded-lg bg-gray-900 px-3 py-1 text-xs text-white"
                  >
                    <Send className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar: Friend Requests, People & Notifications */}
        <div className="space-y-6">
          {friendRequests.length > 0 && (
            <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
              <h3 className="mb-3 font-semibold text-gray-800">Friend Requests</h3>
              <div className="space-y-2">
                {friendRequests.map((fr) => (
                  <div key={fr._id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{fr.fromUid}</span>
                    <div className="flex gap-1">
                      <button
                        onClick={() => respondFriendRequest(fr._id, "accept")}
                        className="rounded bg-green-600 px-2 py-1 text-xs text-white"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => respondFriendRequest(fr._id, "reject")}
                        className="rounded bg-red-500 px-2 py-1 text-xs text-white"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
              <Bell className="h-4 w-4 text-blue-600" /> Notifications
            </h3>
            {notifications.length === 0 ? (
              <p className="text-xs text-gray-500">No notifications yet.</p>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {notifications.map((n) => (
                  <div key={n._id} className="rounded bg-gray-50 p-2 text-xs text-gray-700">
                    {n.message}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="mb-3 font-semibold text-gray-800">Discover People</h3>
            <div className="space-y-2.5 max-h-72 overflow-y-auto">
              {users
                .filter((u) => u.uid !== user?.uid)
                .map((u) => (
                  <div key={u.uid} className="flex items-center justify-between text-sm">
                    <div>
                      <div className="font-medium text-gray-900">{u.name}</div>
                      <div className="text-xs text-gray-500">@{u.username}</div>
                    </div>
                    <button
                      onClick={() => sendFriendRequest(u.uid)}
                      className="flex items-center gap-1 rounded-lg border border-blue-600 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50"
                    >
                      <UserPlus className="h-3.5 w-3.5" /> Add
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
