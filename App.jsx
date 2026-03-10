import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithCustomToken } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, addDoc, updateDoc, deleteDoc, onSnapshot, query } from 'firebase/firestore';
import { 
  Compass, 
  Plus, 
  X, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  MapPin, 
  Calendar, 
  Lock, 
  Unlock,
  ChevronRight,
  Loader2,
  Image as ImageIcon
} from 'lucide-react';

// --- Firebase Configuration ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'odyssey-app';

// --- Main Application ---
export default function App() {
  const [user, setUser] = useState(null);
  const [journeys, setJourneys] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedJourney, setSelectedJourney] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [adminKey, setAdminKey] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    location: '',
    description: '',
    imageUrl: '',
    progress: 0,
    milestones: [''],
    status: 'planned' // planned, in-progress, completed
  });

  // 1. Authentication (Rule 3)
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // 2. Data Fetching (Rule 1 & 2)
  useEffect(() => {
    if (!user) return;

    const q = collection(db, 'artifacts', appId, 'public', 'data', 'journeys');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Simple memory-based sort: Newest first
      setJourneys(items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
    }, (error) => {
      console.error("Firestore error:", error);
    });

    return () => unsubscribe();
  }, [user]);

  // Actions
  const handleSaveJourney = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;

    const data = {
      ...formData,
      progress: Number(formData.progress),
      milestones: formData.milestones.filter(m => m.trim() !== ''),
      createdAt: Date.now()
    };

    try {
      if (selectedJourney?.id && showAddModal) {
        // Edit mode
        await updateDoc(doc(db, 'artifacts', appId, 'public', 'data', 'journeys', selectedJourney.id), data);
      } else {
        // Add mode
        await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'journeys'), data);
      }
      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error("Error saving:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!isAdmin || !window.confirm("Delete this journey from your Odyssey?")) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', 'journeys', id));
      setSelectedJourney(null);
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      location: '',
      description: '',
      imageUrl: '',
      progress: 0,
      milestones: [''],
      status: 'planned'
    });
    setSelectedJourney(null);
  };

  const toggleAdmin = () => {
    if (isAdmin) {
      setIsAdmin(false);
      setAdminKey("");
    } else {
      setIsLoggingIn(true);
    }
  };

  const verifyAdmin = (e) => {
    e.preventDefault();
    // Simple mock authentication logic for the demo
    if (adminKey === "odyssey2024" || adminKey === "admin") {
      setIsAdmin(true);
      setIsLoggingIn(false);
    } else {
      alert("Invalid Admin Key");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-stone-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 font-sans selection:bg-amber-100">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-40 bg-white/70 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-stone-900 rounded-xl">
              <Compass className="w-6 h-6 text-amber-400" />
            </div>
            <h1 className="text-2xl font-serif font-bold tracking-tight">Odyssey</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {isAdmin && (
              <button 
                onClick={() => { resetForm(); setShowAddModal(true); }}
                className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-stone-800 transition-all shadow-lg shadow-stone-200"
              >
                <Plus className="w-4 h-4" /> New Journey
              </button>
            )}
            <button 
              onClick={toggleAdmin}
              className={`p-2 rounded-full transition-colors ${isAdmin ? 'text-amber-600 bg-amber-50' : 'text-stone-400 hover:bg-stone-100'}`}
              title={isAdmin ? "Logged in as Admin" : "Admin Login"}
            >
              {isAdmin ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="pt-40 pb-20 px-6 max-w-6xl mx-auto">
        <div className="max-w-2xl">
          <span className="text-amber-600 font-semibold tracking-widest uppercase text-xs">The Bucket List</span>
          <h2 className="text-5xl md:text-7xl font-serif font-bold mt-4 leading-tight">
            Mapping the <br/><span className="italic text-stone-400">extraordinary.</span>
          </h2>
          <p className="mt-6 text-stone-500 text-lg leading-relaxed">
            A curated chronicle of life's greatest pursuits. From the peaks of the Himalayas to the quiet corners of home.
          </p>
        </div>
      </header>

      {/* Bucket List Grid */}
      <main className="max-w-6xl mx-auto px-6 pb-32">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {journeys.length === 0 ? (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-stone-200 rounded-3xl">
              <p className="text-stone-400">No journeys started yet. {isAdmin ? 'Add your first goal!' : 'Wait for the author to post.'}</p>
            </div>
          ) : (
            journeys.map((item) => (
              <div 
                key={item.id}
                onClick={() => setSelectedJourney(item)}
                className="group relative bg-white rounded-[2rem] overflow-hidden border border-stone-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-500 cursor-pointer"
              >
                {/* Image Placeholder or URL */}
                <div className="aspect-[4/5] overflow-hidden bg-stone-100">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-stone-300">
                      <ImageIcon className="w-12 h-12" />
                    </div>
                  )}
                  {/* Status Badge */}
                  <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-bold uppercase tracking-widest text-stone-800 shadow-sm">
                    {item.status.replace('-', ' ')}
                  </div>
                </div>

                <div className="p-8">
                  <div className="flex items-center gap-2 text-amber-600 mb-2">
                    <MapPin className="w-3 h-3" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{item.location}</span>
                  </div>
                  <h3 className="text-2xl font-serif font-bold mb-4">{item.title}</h3>
                  
                  {/* Progress Ring / Bar Outside */}
                  <div className="flex items-center justify-between">
                    <div className="flex-1 mr-4">
                      <div className="h-1.5 w-full bg-stone-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-stone-900 transition-all duration-1000"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-mono font-bold text-stone-400">{item.progress}%</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Admin Login Modal */}
      {isLoggingIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl p-8 shadow-2xl">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold">Admin Authentication</h3>
              <button onClick={() => setIsLoggingIn(false)} className="p-2 hover:bg-stone-100 rounded-full"><X className="w-5 h-5"/></button>
            </div>
            <form onSubmit={verifyAdmin}>
              <p className="text-sm text-stone-500 mb-4">Enter your secret key to manage Odyssey. (Demo key: "admin")</p>
              <input 
                type="password"
                className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none mb-4"
                placeholder="Admin Key"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                autoFocus
              />
              <button type="submit" className="w-full bg-stone-900 text-white py-3 rounded-xl font-medium hover:bg-stone-800 transition-colors">
                Verify Identity
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-stone-900/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl my-auto">
            <div className="p-8 lg:p-12">
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-3xl font-serif font-bold">
                  {selectedJourney ? 'Edit Journey' : 'New Journey'}
                </h3>
                <button onClick={() => { setShowAddModal(false); resetForm(); }} className="p-3 hover:bg-stone-100 rounded-full transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSaveJourney} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">Title</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g. Northern Lights in Norway"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">Location</label>
                    <input 
                      required
                      type="text"
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none"
                      value={formData.location}
                      onChange={(e) => setFormData({...formData, location: e.target.value})}
                      placeholder="e.g. Tromsø, Norway"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">Description</label>
                  <textarea 
                    rows="3"
                    className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none resize-none"
                    value={formData.description}
                    onChange={(e) => setFormData({...formData, description: e.target.value})}
                    placeholder="Tell the story..."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">Image URL</label>
                    <input 
                      type="url"
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 focus:border-transparent outline-none"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({...formData, imageUrl: e.target.value})}
                      placeholder="https://images.unsplash.com/..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">Status</label>
                    <select 
                      className="w-full px-4 py-3 rounded-xl border border-stone-200 focus:ring-2 focus:ring-stone-900 outline-none"
                      value={formData.status}
                      onChange={(e) => setFormData({...formData, status: e.target.value})}
                    >
                      <option value="planned">Planned</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="flex justify-between text-xs font-bold uppercase tracking-widest text-stone-400 mb-2">
                    Progress <span>{formData.progress}%</span>
                  </label>
                  <input 
                    type="range"
                    className="w-full accent-stone-900"
                    min="0" max="100"
                    value={formData.progress}
                    onChange={(e) => setFormData({...formData, progress: e.target.value})}
                  />
                </div>

                <button type="submit" className="w-full bg-stone-900 text-white py-4 rounded-2xl font-bold hover:bg-stone-800 transition-all shadow-xl shadow-stone-200">
                  {selectedJourney ? 'Update Journey' : 'Begin Journey'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* View Journey Modal (Pop up) */}
      {selectedJourney && !showAddModal && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-stone-900/60 backdrop-blur-md transition-all duration-300">
          <div className="bg-white w-full max-w-4xl md:rounded-[3rem] h-[90vh] md:h-auto md:max-h-[85vh] overflow-hidden flex flex-col md:flex-row shadow-2xl relative animate-in slide-in-from-bottom-10">
            
            {/* Close Button */}
            <button 
              onClick={() => setSelectedJourney(null)}
              className="absolute top-6 right-6 z-10 p-3 bg-white/20 backdrop-blur-md hover:bg-white/40 rounded-full text-white md:text-stone-900 md:bg-stone-100 md:hover:bg-stone-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Media Panel */}
            <div className="w-full md:w-1/2 h-64 md:h-auto relative bg-stone-200">
              {selectedJourney.imageUrl ? (
                <img src={selectedJourney.imageUrl} alt={selectedJourney.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center"><ImageIcon className="w-20 h-20 text-stone-300" /></div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent md:hidden" />
              <div className="absolute bottom-6 left-6 text-white md:hidden">
                <h3 className="text-3xl font-serif font-bold">{selectedJourney.title}</h3>
                <p className="flex items-center gap-1 text-sm opacity-80 mt-1"><MapPin className="w-4 h-4"/> {selectedJourney.location}</p>
              </div>
            </div>

            {/* Content Panel */}
            <div className="flex-1 p-8 lg:p-16 overflow-y-auto">
              <div className="hidden md:block mb-8">
                <div className="flex items-center gap-2 text-amber-600 mb-2">
                  <MapPin className="w-4 h-4" />
                  <span className="text-xs font-bold uppercase tracking-widest">{selectedJourney.location}</span>
                </div>
                <h3 className="text-4xl font-serif font-bold leading-tight">{selectedJourney.title}</h3>
              </div>

              <div className="space-y-8">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-4">The Quest</h4>
                  <p className="text-stone-600 leading-relaxed text-lg">
                    {selectedJourney.description || "The story of this journey is still being written."}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-8 py-8 border-y border-stone-100">
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-2">Completion</h4>
                    <p className="text-3xl font-mono font-bold">{selectedJourney.progress}%</p>
                  </div>
                  <div>
                    <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-stone-400 mb-2">Current Status</h4>
                    <p className="text-lg font-medium capitalize">{selectedJourney.status.replace('-', ' ')}</p>
                  </div>
                </div>

                {isAdmin && (
                  <div className="flex items-center gap-4 pt-4">
                    <button 
                      onClick={() => {
                        setFormData({...selectedJourney});
                        setShowAddModal(true);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 py-3 border-2 border-stone-100 hover:bg-stone-50 rounded-2xl transition-all"
                    >
                      <Edit3 className="w-4 h-4" /> Edit
                    </button>
                    <button 
                      onClick={() => handleDelete(selectedJourney.id)}
                      className="p-3 border-2 border-stone-100 hover:bg-red-50 hover:border-red-100 hover:text-red-500 rounded-2xl transition-all"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="py-20 border-t border-stone-100 text-center">
        <p className="text-stone-400 text-sm font-serif italic">
          &copy; {new Date().getFullYear()} Odyssey — Built for the bold.
        </p>
      </footer>
    </div>
  );
}
