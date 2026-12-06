import { useEffect, useRef, useState } from 'react';
import {
addDoc,
collection,
onSnapshot,
orderBy,
query,
serverTimestamp,
} from 'firebase/firestore';
import { saveFCMToken } from '../notification.jsx';
import {
  showNotification,
  requestNotificationPermission,
  registerAndroidPushNotifications,
} from '../notification.jsx';

import { firestore } from '../firebase-config.jsx';

export const Chat = ({ room, user, onLeave }) => {
const [messages, setMessages] = useState([]);
const [newMessage, setNewMessage] = useState('');
const [sending, setSending] = useState(false);
const [error, setError] = useState('');

const previousMessageIds = useRef(new Set());
const firstSnapshot = useRef(true);
const bottomRef = useRef(null);

// Request browser notification permission
useEffect(() => {
  let active = true;

  const setupNotifications = async () => {
    const permitted = await requestNotificationPermission();

    if (!active || !permitted) {
      return;
    }

    await registerAndroidPushNotifications(async (token) => {
  if (active) {
    await saveFCMToken(token);
  }
});
  };

  setupNotifications();

  return () => {
    active = false;
  };
}, []);

// Listen for real-time messages from Firestore
useEffect(() => {
const messagesRef = collection(
firestore,
'rooms',
room,
'messages'
);


const messagesQuery = query(
  messagesRef,
  orderBy('createdAt', 'asc')
);

// Reset tracking when switching rooms
previousMessageIds.current = new Set();
firstSnapshot.current = true;

const unsubscribe = onSnapshot(
  messagesQuery,
  (snapshot) => {
    const updatedMessages = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));

    if (firstSnapshot.current) {
      // Don't notify about messages already in the room
      previousMessageIds.current = new Set(
        updatedMessages.map((message) => message.id)
      );

      firstSnapshot.current = false;
    } else {
      updatedMessages.forEach((message) => {
        const isNewMessage = !previousMessageIds.current.has(
          message.id
        );

        const isOtherUser = message.uid !== user.uid;

        if (isNewMessage && isOtherUser) {
          showNotification(
            message.displayName || 'New message',
            message.text || 'Sent you a message',
            message.photoURL || ''
          );
        }
      });

      previousMessageIds.current = new Set(
        updatedMessages.map((message) => message.id)
      );
    }

    setMessages(updatedMessages);
    setError('');
  },
  (snapshotError) => {
    console.error('Firestore listener failed:', snapshotError);
    setError('Unable to load messages. Check your Firestore rules.');
  }
);

return unsubscribe;


}, [room, user.uid]);

// Scroll to the latest message
useEffect(() => {
bottomRef.current?.scrollIntoView({
behavior: 'smooth',
});
}, [messages]);

// Send a message
const sendMessage = async (event) => {
event.preventDefault();


const text = newMessage.trim();

if (!text || sending) return;

setSending(true);
setError('');

try {
  await addDoc(
    collection(firestore, 'rooms', room, 'messages'),
    {
      text,
      uid: user.uid,
      displayName: user.displayName || user.email || 'User',
      photoURL: user.photoURL || '',
      createdAt: serverTimestamp(),
    }
  );

  setNewMessage('');
} catch (sendError) {
  console.error('Unable to send message:', sendError);
  setError('Message could not be sent. Check your Firestore rules.');
} finally {
  setSending(false);
}


};

return ( <section className="chat-layout"> <header className="chat-header"> <button
       className="back-button"
       onClick={onLeave}
       aria-label="Leave room"
     >
← </button>


    <div className="room-avatar">#</div>

    <div className="chat-title">
      <h2>{room}</h2>
      <span>Real-time conversation</span>
    </div>

    <div className="online-indicator">
      <span />
      Connected
    </div>
  </header>

  <div className="messages">
    {messages.length === 0 && !error && (
      <div className="empty-chat">
        <div className="empty-chat-icon">✦</div>
        <h3>It's quiet in here.</h3>
        <p>
          Send the first message and get the conversation started.
        </p>
      </div>
    )}

    {messages.map((message) => {
      const ownMessage = message.uid === user.uid;

      const avatarUrl =
        message.photoURL ||
        `https://ui-avatars.com/api/?name=${encodeURIComponent(
          message.displayName || 'User'
        )}&background=e8e8f7&color=333`;

      return (
        <div
          key={message.id}
          className={`message-row ${
            ownMessage ? 'own-message' : ''
          }`}
        >
          {!ownMessage && (
            <img
              className="message-avatar"
              src={avatarUrl}
              alt={`${message.displayName || 'User'} profile`}
            />
          )}

          <div className="message-content">
            {!ownMessage && (
              <span className="message-sender">
                {message.displayName || 'User'}
              </span>
            )}

            <div className="message-bubble">
              {message.text}
            </div>
          </div>
        </div>
      );
    })}

    {error && (
      <p className="error-message">{error}</p>
    )}

    <div ref={bottomRef} />
  </div>

  <form className="message-form" onSubmit={sendMessage}>
    <input
      type="text"
      value={newMessage}
      onChange={(event) => setNewMessage(event.target.value)}
      placeholder={`Message #${room}`}
      aria-label="Message"
      autoComplete="off"
    />

    <button
      type="submit"
      disabled={!newMessage.trim() || sending}
      aria-label="Send message"
    >
      {sending ? 'Sending...' : 'Send ↑'}
    </button>
  </form>

  <div className="chat-footer">
    Messages are visible to everyone in this room.
  </div>
</section>


);
};
