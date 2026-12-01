import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Plus,
  Upload,
  Download,
  Edit3,
  Trash2,
  BookOpen,
  CheckCircle2,
  XCircle,
  MapPin,
  FileSpreadsheet,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';

const emptyBookForm = {
  title: '',
  author: '',
  isbn: '',
  category: 'Database Systems',
  publisher: '',
  publishedYear: new Date().getFullYear(),
  totalCopies: 3,
  shelfLocation: 'A-01',
  description: '',
};

const SAMPLE_CSV_CONTENT = `title,author,isbn,category,publisher,publishedYear,totalCopies,shelfLocation,description
Fundamentals of Database Systems,Ramez Elmasri & Shamkant Navathe,978-0133970777,Database Systems,Pearson,2020,5,CS-102,Core textbook on ER modeling relational algebra and normalization.
Node.js Design Patterns,Mario Casciaro & Luciano Mammino,978-1839214110,Web Development,Packt Publishing,2020,4,WD-210,Design and implement production-grade Node.js applications.
Learning React,Alex Banks & Eve Porcello,978-1492051725,Web Development,O'Reilly Media,2020,6,WD-211,Modern patterns for developing React apps with Hooks and Context.`;

export default function BooksPage() {
  const { isStaff, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [availability, setAvailability] = useState('all');

  // Modals
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [savingBook, setSavingBook] = useState(false);

  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkFile, setBulkFile] = useState(null);
  const [uploadingBulk, setUploadingBulk] = useState(false);
  const [bulkResult, setBulkResult] = useState(null);

  const [issuingBookId, setIssuingBookId] = useState(null);

  const fetchBooksAndCategories = useCallback(async () => {
    setLoading(true);
    try {
      const [booksRes, catsRes] = await Promise.all([
        api.get('/books', {
          params: {
            search: search || undefined,
            category: selectedCategory !== 'all' ? selectedCategory : undefined,
            availability: availability !== 'all' ? availability : undefined,
          },
        }),
        api.get('/books/categories'),
      ]);
      setBooks(booksRes.data.books || []);
      setCategories(catsRes.data.categories || []);
    } catch {
      toast.error('Failed to load books catalogue');
    } finally {
      setLoading(false);
    }
  }, [search, selectedCategory, availability]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchBooksAndCategories();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchBooksAndCategories]);

  useEffect(() => {
    if (!isStaff) return;
    const action = searchParams.get('action');
    if (action === 'add') {
      openAddModal();
      setSearchParams({});
    } else if (action === 'bulk') {
      setBulkResult(null);
      setBulkFile(null);
      setBulkModalOpen(true);
      setSearchParams({});
    }
  }, [searchParams, isStaff, setSearchParams]);

  const openAddModal = () => {
    setEditingBook(null);
    setBookForm(emptyBookForm);
    setBookModalOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setBookForm({
      title: book.title || '',
      author: book.author || '',
      isbn: book.isbn || '',
      category: book.category || 'General',
      publisher: book.publisher || '',
      publishedYear: book.publishedYear || new Date().getFullYear(),
      totalCopies: book.totalCopies || 1,
      shelfLocation: book.shelfLocation || 'A-01',
      description: book.description || '',
    });
    setBookModalOpen(true);
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSavingBook(true);
    try {
      if (editingBook) {
        await api.put(`/books/${editingBook._id}`, bookForm);
        toast.success('Book updated successfully');
      } else {
        await api.post('/books', bookForm);
        toast.success('Book added to catalogue');
      }
      setBookModalOpen(false);
      fetchBooksAndCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save book');
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (book) => {
    if (!window.confirm(`Delete "${book.title}" from your library catalogue?`)) return;
    try {
      await api.delete(`/books/${book._id}`);
      toast.success('Book deleted');
      fetchBooksAndCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete book');
    }
  };

  const handleDownloadSampleCSV = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smartlibrary_sample_books.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!bulkFile) {
      toast.error('Please choose a CSV or JSON file first');
      return;
    }
    setUploadingBulk(true);
    setBulkResult(null);
    try {
      const formData = new FormData();
      formData.append('file', bulkFile);
      const { data } = await api.post('/books/bulk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setBulkResult(data);
      toast.success(data.message);
      fetchBooksAndCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Bulk upload failed');
    } finally {
      setUploadingBulk(false);
    }
  };

  const handleStudentIssue = async (book) => {
    setIssuingBookId(book._id);
    try {
      const { data } = await api.post('/circulation/student-issue', { bookId: book._id });
      toast.success(data.message || `Issued "${book.title}"!`);
      fetchBooksAndCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not issue book');
    } finally {
      setIssuingBookId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            {isStaff ? 'Book Catalogue Management' : `Books in ${user?.library?.name || 'Library'}`}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {isStaff
              ? 'Add books individually, bulk upload via CSV/JSON, and monitor copy availability.'
              : 'Browse all books in your library and issue available copies instantly.'}
          </p>
        </div>

        {isStaff && (
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => {
                setBulkFile(null);
                setBulkResult(null);
                setBulkModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold shadow-sm transition"
            >
              <Upload className="w-4 h-4 text-indigo-600" />
              Bulk Upload CSV
            </button>
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md shadow-indigo-600/20 transition"
            >
              <Plus className="w-4 h-4" />
              Add Book
            </button>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, author, ISBN, or subject..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          value={availability}
          onChange={(e) => setAvailability(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="all">All Availability</option>
          <option value="available">Available Only</option>
          <option value="unavailable">Out of Stock</option>
        </select>
      </div>

      {/* Books Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No books found</h3>
          <p className="text-sm text-slate-500 mt-1">
            {isStaff
              ? 'Click "Add Book" or "Bulk Upload CSV" to add books to your library.'
              : 'Try adjusting your search or filters.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {books.map((book) => {
            const isAvailable = book.availableCopies > 0;
            return (
              <div
                key={book._id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold">
                      {book.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        isAvailable
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {isAvailable ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" />
                      )}
                      {isAvailable
                        ? `${book.availableCopies}/${book.totalCopies} Available`
                        : 'Out of Stock'}
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-extrabold text-slate-900 line-clamp-2">
                    {book.title}
                  </h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">by {book.author}</p>

                  {book.description && (
                    <p className="mt-2.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {book.description}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                    <div>
                      <span className="text-slate-400">ISBN:</span>{' '}
                      <span className="font-mono text-slate-700">{book.isbn}</span>
                    </div>
                    <div className="flex items-center gap-1 justify-end">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>Shelf {book.shelfLocation || 'A-01'}</span>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {isStaff ? (
                    <>
                      <span className="text-[11px] text-slate-400">
                        {book.publisher ? `${book.publisher} (${book.publishedYear})` : book.publishedYear}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openEditModal(book)}
                          className="p-2 rounded-lg text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 transition"
                          title="Edit book"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteBook(book)}
                          className="p-2 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition"
                          title="Delete book"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </>
                  ) : (
                    <button
                      onClick={() => handleStudentIssue(book)}
                      disabled={!isAvailable || issuingBookId === book._id}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition inline-flex items-center justify-center gap-1.5 ${
                        isAvailable
                          ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {issuingBookId === book._id
                        ? 'Issuing...'
                        : isAvailable
                        ? 'Issue Book Now'
                        : 'Currently Unavailable'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Book Modal */}
      <Modal
        isOpen={bookModalOpen}
        onClose={() => setBookModalOpen(false)}
        title={editingBook ? 'Edit Book Details' : 'Add New Book'}
        subtitle="Books are automatically scoped to your active library."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveBook} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Book Title *</label>
              <input
                required
                value={bookForm.title}
                onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
                placeholder="e.g. Database System Concepts"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Author *</label>
              <input
                required
                value={bookForm.author}
                onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })}
                placeholder="Author name"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ISBN *</label>
              <input
                required
                value={bookForm.isbn}
                onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })}
                placeholder="978-0078022159"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <input
                value={bookForm.category}
                onChange={(e) => setBookForm({ ...bookForm, category: e.target.value })}
                placeholder="e.g. Database Systems"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Publisher</label>
              <input
                value={bookForm.publisher}
                onChange={(e) => setBookForm({ ...bookForm, publisher: e.target.value })}
                placeholder="e.g. Pearson"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Total Copies *</label>
              <input
                type="number"
                min={1}
                required
                value={bookForm.totalCopies}
                onChange={(e) => setBookForm({ ...bookForm, totalCopies: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Shelf Location & Year
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={bookForm.shelfLocation}
                  onChange={(e) => setBookForm({ ...bookForm, shelfLocation: e.target.value })}
                  placeholder="CS-101"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <input
                  type="number"
                  value={bookForm.publishedYear}
                  onChange={(e) => setBookForm({ ...bookForm, publishedYear: Number(e.target.value) })}
                  placeholder="2024"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={bookForm.description}
                onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })}
                placeholder="Short summary of the book..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setBookModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingBook}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {savingBook ? 'Saving...' : editingBook ? 'Update Book' : 'Save Book'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Upload Modal */}
      <Modal
        isOpen={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title="Bulk Upload Books (CSV / JSON)"
        subtitle="Import multiple books into your library catalogue in one click."
      >
        <form onSubmit={handleBulkUpload} className="space-y-4">
          <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="w-8 h-8 text-indigo-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-indigo-950">Need the exact CSV format?</p>
                <p className="text-[11px] text-indigo-700">
                  Columns: title, author, isbn, category, publisher, publishedYear, totalCopies, shelfLocation
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadSampleCSV}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white text-indigo-700 border border-indigo-200 text-xs font-bold hover:bg-indigo-100 shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Sample CSV
            </button>
          </div>

          <label className="block border-2 border-dashed border-slate-300 hover:border-indigo-400 rounded-2xl p-6 text-center cursor-pointer transition bg-slate-50">
            <Upload className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              {bulkFile ? bulkFile.name : 'Click to select a .csv or .json file'}
            </p>
            <p className="text-xs text-slate-400 mt-1">Maximum file size: 5 MB</p>
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
            />
          </label>

          {bulkResult && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <p className="font-bold text-slate-800">{bulkResult.message}</p>
              <p className="text-emerald-700">Inserted: {bulkResult.insertedCount} books</p>
              {bulkResult.skippedCount > 0 && (
                <p className="text-amber-700">Skipped: {bulkResult.skippedCount} rows</p>
              )}
              {bulkResult.errors?.length > 0 && (
                <ul className="list-disc pl-4 text-rose-600 max-h-28 overflow-y-auto pt-1">
                  {bulkResult.errors.map((err, i) => (
                    <li key={i}>{err}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setBulkModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={uploadingBulk || !bulkFile}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {uploadingBulk ? 'Uploading...' : 'Upload Books'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
