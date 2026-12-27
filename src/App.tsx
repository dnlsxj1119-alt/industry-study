import React, { useState, useEffect, useMemo } from 'react';
import { MemberSelect } from './components/MemberSelect';
import { Layout } from './components/Layout';
import { PostModal } from './components/Board/PostModal';
import { PostFormModal } from './components/Board/PostFormModal';
import { BookModal } from './components/Book/BookModal';
import { BookFormModal } from './components/Book/BookFormModal';
import { Plus } from 'lucide-react';
import { api, isSupabaseConfigured } from './lib/supabase';
import { Post, Category, Member, AppUpdate, Book, Notification, Presentation } from './types';
import { getWeeklyTaskProgress, getBacklog } from './lib/weeklyTasks';
import { ACTIVE_MEMBERS } from './constants/members';
import { TabId } from './components/Sidebar';
import { NotificationBell } from './components/NotificationBell';
import { WeeklyCelebration } from './components/Widgets/WeeklyCelebration';

// Pages
import { HomePage } from './pages/HomePage';
import { BoardPage } from './pages/BoardPage';
import { BookPage } from './pages/BookPage';
import { CalendarPage } from './pages/CalendarPage';
import { BookmarkPage } from './pages/BookmarkPage';
import { PresentationPage } from './pages/PresentationPage';
import { DiscussionPage } from './pages/DiscussionPage';
import { MemberPage } from './pages/MemberPage';
import { UpdatePage } from './pages/UpdatePage';
import { MapPage } from './pages/MapPage';

function App() {
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [currentTab, setCurrentTab] = useState<TabId>('홈');
  
  const [posts, setPosts] = useState<Post[]>([]);
  const [activeCategory, setActiveCategory] = useState<Category>('전체');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | undefined>(undefined);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [editingBook, setEditingBook] = useState<Book | undefined>(undefined);
  const [isBookFormOpen, setIsBookFormOpen] = useState(false);
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({});
  const [commentedMembers, setCommentedMembers] = useState<Record<string, string[]>>({});
  const [bookCommentCounts, setBookCommentCounts] = useState<Record<string, number>>({});
  const [bookmarkedPostIds, setBookmarkedPostIds] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<string[]>(['반도체', 'AI', '자동차', '배터리', '전력/에너지', '경제/시장']);
  const [isLoading, setIsLoading] = useState(false);
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [presentationsLoaded, setPresentationsLoaded] = useState(false);
  // 홈의 할 일에서 발표자료 작성 창을 열 때 (date: 밀린 주의 발표 예정일)
  const [openPresentationForm, setOpenPresentationForm] = useState<{ date?: string } | null>(null);
  // 밀린 일에서 기사를 늦게 올릴 때 미리 채울 스터디 날짜
  const [newPostDate, setNewPostDate] = useState<string | undefined>(undefined);
  const [activeTagFilter, setActiveTagFilter] = useState<string | null>(null);

  // Check localStorage for saved member on initial load
  useEffect(() => {
    const savedMember = localStorage.getItem('study_board_member') as Member;
    if (savedMember && ACTIVE_MEMBERS.includes(savedMember)) {
      setCurrentMember(savedMember);
    }
  }, []);

  const handleMemberSelect = (member: Member) => {
    setCurrentMember(member);
    localStorage.setItem('study_board_member', member);
  };

  const loadData = async () => {
    setIsLoading(true);
    try {
      const fetchedPosts = await api.getPosts();
      setPosts(fetchedPosts);

      const fetchedBooks = await api.getBooks();
      setBooks(fetchedBooks);

      setPresentations(await api.getPresentations());
      setPresentationsLoaded(true);

      // Load comment counts and commented members
      const counts: Record<string, number> = {};
      const members: Record<string, string[]> = {};
      for (const post of fetchedPosts) {
        const comments = await api.getComments(post.id);
        counts[post.id] = comments.length;
        members[post.id] = Array.from(new Set(comments.map(c => c.author)));
      }
      setCommentCounts(counts);
      setCommentedMembers(members);

      // Load comment counts for books
      const bookCounts: Record<string, number> = {};
      for (const book of fetchedBooks) {
        const bookComments = await api.getBookComments(book.id);
        bookCounts[book.id] = bookComments.length;
      }
      setBookCommentCounts(bookCounts);

      // Load bookmarks for current user
      if (currentMember) {
        const allBookmarks = await api.getBookmarks();
        const userBookmarks = allBookmarks.filter(b => b.author === currentMember);
        setBookmarkedPostIds(new Set(userBookmarks.map(b => b.post_id)));
      }

      // Also fetch categories
      const fetchedCategories = await api.getCategories();
      if (fetchedCategories.length > 0) {
        setCategories(fetchedCategories);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (currentMember) {
      loadData();
    }
  }, [currentMember]);

  // 발표자료 탭에서 올리거나 지울 때 이번 주 할 일을 다시 계산한다
  useEffect(() => {
    const refresh = async () => setPresentations(await api.getPresentations());
    window.addEventListener('presentations_changed', refresh);
    return () => window.removeEventListener('presentations_changed', refresh);
  }, []);

  const weeklyProgress = useMemo(
    () => (currentMember ? getWeeklyTaskProgress(currentMember, posts, presentations, commentedMembers) : undefined),
    [currentMember, posts, presentations, commentedMembers]
  );

  const backlog = useMemo(
    () => (currentMember ? getBacklog(currentMember, posts, presentations, commentedMembers) : []),
    [currentMember, posts, presentations, commentedMembers]
  );

  const handleTagClick = (tag: string) => {
    setActiveTagFilter(tag);
    setActiveCategory('전체');
    setCurrentTab('보드');
  };

  const handleToggleBookmark = async (e: React.MouseEvent, postId: string) => {
    e.stopPropagation();
    if (!currentMember) return;

    const wasBookmarked = bookmarkedPostIds.has(postId);
    const applyBookmark = (bookmarked: boolean) => {
      setBookmarkedPostIds(prev => {
        const newSet = new Set(prev);
        if (bookmarked) newSet.add(postId); else newSet.delete(postId);
        return newSet;
      });
    };

    // Optimistic update so the icon responds immediately; revert if the save fails.
    applyBookmark(!wasBookmarked);
    try {
      const isNowBookmarked = await api.toggleBookmark(postId, currentMember);
      applyBookmark(isNowBookmarked);
    } catch (err) {
      console.error('Error toggling bookmark:', err);
      applyBookmark(wasBookmarked);
      alert('북마크 저장에 실패했습니다. 잠시 후 다시 시도해주세요.');
    }
  };

  // Log fallback warning to console instead of showing UI banner
  useEffect(() => {
    if (!isSupabaseConfigured) {
      console.warn("Supabase 환경 변수가 설정되지 않아 Fallback 데이터를 사용 중입니다.");
    }
  }, []);

  if (!currentMember) {
    return <MemberSelect onSelect={handleMemberSelect} />;
  }

  const renderCurrentPage = () => {
    const commonProps = {
      posts,
      books,
      currentMember,
      commentCounts,
      commentedMembers,
      bookCommentCounts,
      bookmarkedPostIds,
      onToggleBookmark: handleToggleBookmark,
      onPostClick: setSelectedPost,
      onEdit: (post: Post) => {
        setEditingPost(post);
        setIsFormOpen(true);
      }
    };

    switch (currentTab) {
      case '홈':
        return (
          <HomePage
            {...commonProps}
            onGoToUpdates={() => setCurrentTab('업데이트')}
            onTagClick={handleTagClick}
            presentations={presentationsLoaded ? presentations : undefined}
            weeklyProgress={weeklyProgress}
            backlog={backlog}
            onAddArticle={(date) => { setEditingPost(undefined); setNewPostDate(date); setIsFormOpen(true); }}
            onAddPresentation={(date) => { setOpenPresentationForm({ date }); setCurrentTab('발표자료'); }}
            onOpenPost={setSelectedPost}
          />
        );
      case '보드':
        return (
          <BoardPage
            {...commonProps}
            activeCategory={activeCategory}
            setActiveCategory={setActiveCategory}
            categories={categories}
            activeTagFilter={activeTagFilter}
            onClearTagFilter={() => setActiveTagFilter(null)}
          />
        );
      case '책':
        return (
          <BookPage
            books={books}
            currentMember={currentMember}
            commentCounts={bookCommentCounts}
            onBookClick={setSelectedBook}
            onEdit={(book: Book) => {
              setEditingBook(book);
              setIsBookFormOpen(true);
            }}
          />
        );
      case '달력':
        return (
          <CalendarPage
            {...commonProps}
            onBookClick={setSelectedBook}
            onEditBook={(book: Book) => {
              setEditingBook(book);
              setIsBookFormOpen(true);
            }}
          />
        );
      case '북마크':
        return <BookmarkPage {...commonProps} />;
      case '발표자료':
        return (
          <PresentationPage
            currentMember={currentMember}
            autoOpenForm={!!openPresentationForm}
            autoOpenDate={openPresentationForm?.date}
            onAutoOpenHandled={() => setOpenPresentationForm(null)}
          />
        );
      case '지도':
        return <MapPage posts={posts} onPostClick={setSelectedPost} onGoToPresentations={() => setCurrentTab('발표자료')} />;
      case '업데이트':
        return <UpdatePage currentMember={currentMember} />;
      case '멤버':
        return <MemberPage {...commonProps} />;
      default:
        return <HomePage {...commonProps} onGoToUpdates={() => setCurrentTab('업데이트')} />;
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (notification.book_id) {
      let book = books.find(b => b.id === notification.book_id);
      if (!book) {
        const allBooks = await api.getBooks();
        book = allBooks.find(b => b.id === notification.book_id);
      }
      if (book) {
        setSelectedBook(book);
      }
      return;
    }

    let post = posts.find(p => p.id === notification.post_id);
    if (!post) {
      const allPosts = await api.getPosts();
      post = allPosts.find(p => p.id === notification.post_id);
    }
    if (post) {
      setSelectedPost(post);
    }
  };

  if (!currentMember) {
    return <MemberSelect onSelect={handleMemberSelect} />;
  }

  return (
    <Layout 
      currentMember={currentMember} 
      onChangeMember={() => {
        setCurrentMember(null);
        localStorage.removeItem('study_board_member');
      }}
      currentTab={currentTab}
      onChangeTab={setCurrentTab}
      todoRemaining={weeklyProgress?.remaining ?? 0}
    >
      {/* Header Actions */}
      <div className="flex justify-end items-center space-x-3 sticky top-0 z-30 -mx-4 px-4 py-2 mb-4 bg-gray-50/95 backdrop-blur-sm border-b border-gray-100 md:mx-0 md:p-0 md:mb-6 md:bg-transparent md:backdrop-blur-none md:border-0 md:pointer-events-none">
        <span className="md:hidden mr-auto text-lg font-bold bg-gradient-to-r from-primary-600 to-indigo-600 bg-clip-text text-transparent">
          Industry Study
        </span>
        <NotificationBell currentMember={currentMember} onNotificationClick={handleNotificationClick} />
        {currentTab === '책' ? (
          <button
            onClick={() => { setEditingBook(undefined); setIsBookFormOpen(true); }}
            aria-label="책 등록하기"
            className="flex items-center px-3 md:px-5 py-2.5 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-all shadow-sm hover:shadow active:scale-95 pointer-events-auto"
          >
            <Plus className="w-5 h-5 md:mr-2" />
            <span className="hidden md:inline">책 등록하기</span>
          </button>
        ) : !['발표자료', '지도', '업데이트'].includes(currentTab) && (
          <button
            onClick={() => { setEditingPost(undefined); setNewPostDate(undefined); setIsFormOpen(true); }}
            aria-label="기사 공유하기"
            className="flex items-center px-3 md:px-5 py-2.5 bg-gray-900 text-white rounded-xl font-medium hover:bg-gray-800 transition-all shadow-sm hover:shadow active:scale-95 pointer-events-auto"
          >
            <Plus className="w-5 h-5 md:mr-2" />
            <span className="hidden md:inline">기사 공유하기</span>
          </button>
        )}
      </div>

      {renderCurrentPage()}

      <WeeklyCelebration member={currentMember} progress={weeklyProgress} />

      {/* Modals */}
      {selectedPost && (
        <PostModal 
          post={selectedPost} 
          currentMember={currentMember} 
          isBookmarked={bookmarkedPostIds.has(selectedPost.id)}
          onToggleBookmark={(e) => handleToggleBookmark(e, selectedPost.id)}
          onClose={() => {
            setSelectedPost(null);
            loadData(); // refresh comment counts
          }} 
          onEdit={(post) => {
            setEditingPost(post);
            setIsFormOpen(true);
          }}
        />
      )}

      {isFormOpen && (
        <PostFormModal 
          currentMember={currentMember} 
          editPost={editingPost}
          defaultStudyDate={newPostDate}
          categories={categories}
          onAddCategory={async (newCat) => {
            try {
              await api.addCategory(newCat);
            } catch (err: any) {
              // Ignore unique constraint violation (code '23505')
              if (err?.code !== '23505') {
                throw err;
              }
            }
            const updated = await api.getCategories();
            if (updated.length > 0) setCategories(updated);
          }}
          onClose={() => {
            setIsFormOpen(false);
            setEditingPost(undefined);
            setNewPostDate(undefined);
          }} 
          onSuccess={() => {
            setIsFormOpen(false);
            setEditingPost(undefined);
            setNewPostDate(undefined);
            loadData();
          }}
        />
      )}

      {selectedBook && (
        <BookModal
          book={selectedBook}
          currentMember={currentMember}
          onClose={() => {
            setSelectedBook(null);
            loadData();
          }}
          onEdit={(book) => {
            setEditingBook(book);
            setIsBookFormOpen(true);
          }}
        />
      )}

      {isBookFormOpen && (
        <BookFormModal
          currentMember={currentMember}
          editBook={editingBook}
          onClose={() => {
            setIsBookFormOpen(false);
            setEditingBook(undefined);
          }}
          onSuccess={() => {
            setIsBookFormOpen(false);
            setEditingBook(undefined);
            loadData();
          }}
        />
      )}
    </Layout>
  );
}

export default App;
