import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import Cookies from 'universal-cookie';

import './App.css';
import { Auth } from './components/Auth';
import { Chat } from './components/Chat';
import { auth } from './firebase-config.jsx';

const cookies = new Cookies();

function App() {
const [user, setUser] = useState(null);
const [authLoading, setAuthLoading] = useState(true);
const [room, setRoom] = useState('');
const [roomInput, setRoomInput] = useState('');

useEffect(() => {
const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
setUser(currentUser);
setAuthLoading(false);


  if (!currentUser) {
    cookies.remove('auth-token', { path: '/' });
    setRoom('');
  }
});

return unsubscribe;


}, []);

const handleSignOut = async () => {
try {
await signOut(auth);
cookies.remove('auth-token', { path: '/' });
setRoom('');
} catch (error) {
console.error('Sign-out failed:', error);
}
};

if (authLoading) {
return ( <main className="loading-page"> <div className="loader" /> <p>Connecting to Superchat...</p> </main>
);
}

if (!user) {
return <Auth setIsAuth={() => {}} />;
}

const joinRoom = (event) => {
event.preventDefault();


const trimmedRoom = roomInput.trim();

if (trimmedRoom) {
  setRoom(trimmedRoom);
}


};

return ( <main className="app-shell"> <header className="topbar"> <div className="brand"> <div className="brand-icon small">S</div> <span>Superchat</span> </div>


   <div className="profile">
  <div className="profile-info">
    <strong>{user.displayName || 'Google User'}</strong>
    <span>{user.email}</span>
  </div>

{user.photoURL ? (
<img
className="avatar"
src={user.photoURL}
alt={`${user.displayName || 'Google'} profile`}
referrerPolicy="no-referrer"
onError={(event) => {
event.currentTarget.style.display = 'none';
}}
/>
) : ( <div className="avatar-fallback">
{(user.displayName || user.email || 'U')
.charAt(0)
.toUpperCase()} </div>
)}

  <button className="signout-button" onClick={handleSignOut}>
    Sign out
  </button>
</div>

  </header>

  {room ? (
    <Chat
      room={room}
      user={user}
      onLeave={() => setRoom('')}
    />
  ) : (
    <section className="room-page">
      <div className="room-card">
        <div className="room-icon">#</div>

        <h1>Join a conversation</h1>

        <p>
          Enter the same room ID in both browsers to chat together.
        </p>

        <form onSubmit={joinRoom}>
          <label htmlFor="room-id">Room ID</label>

          <input
            id="room-id"
            type="text"
            placeholder="e.g. friends-room"
            value={roomInput}
            onChange={(event) => setRoomInput(event.target.value)}
            required
          />

          <button className="primary-button" type="submit">
            Enter chat <span>→</span>
          </button>
        </form>

        <div className="room-tip">
          <span>TIP</span>
          Both users must enter exactly the same room ID.
        </div>
      </div>
    </section>
  )}
</main>


);
}

export default App;
