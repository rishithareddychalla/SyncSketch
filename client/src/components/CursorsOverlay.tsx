import React from 'react';
import { useSyncSketch } from '../context/SyncSketchContext';

export const CursorsOverlay: React.FC = () => {
  const { users, currentUser, zoom, pan } = useSyncSketch();

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {users
        .filter((user) => user.id !== currentUser?.id && user.cursor)
        .map((user) => {
          const screenX = user.cursor!.x * zoom + pan.x;
          const screenY = user.cursor!.y * zoom + pan.y;

          // Clip cursors that fall outside the viewport bounds
          if (screenX < 0 || screenY < 0 || screenX > window.innerWidth || screenY > window.innerHeight) {
            return null;
          }

          return (
            <div
              key={user.id}
              className="absolute transition-all duration-75 ease-out select-none"
              style={{
                left: `${screenX}px`,
                top: `${screenY}px`,
              }}
            >
              {/* Cursor Arrow */}
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="drop-shadow-md"
              >
                <path
                  d="M1 1L6.2 15L8.6 9L14.6 6.6L1 1Z"
                  fill={user.color}
                  stroke="white"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>

              {/* User Tag Card */}
              <div
                className="ml-3 mt-2 px-2.5 py-1 rounded-md text-xs font-semibold shadow-lg border backdrop-blur-md flex items-center gap-1.5"
                style={{
                  backgroundColor: `${user.color}18`, // Hex opacity
                  borderColor: user.color,
                  color: user.color,
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: user.color }} />
                {user.name}
              </div>
            </div>
          );
        })}
    </div>
  );
};
