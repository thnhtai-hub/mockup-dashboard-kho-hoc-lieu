
import type React from 'react';
// MenuIcon removed as it is no longer needed

interface HeaderProps {
  title: string;
}

export const Header: React.FC<HeaderProps> = ({ title }) => {
  return (
    <header className="relative z-10 flex items-center justify-between h-16 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 shadow-sm">
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white ml-0 tracking-wide">{title}</h1>
      </div>
      
      <div className="flex items-center">
        {/* Placeholder for user profile, notifications, etc. */}
        <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
                <span className="block text-base font-bold text-gray-800 dark:text-gray-100">Hiệu trưởng</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">Admin</span>
            </div>
            <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full overflow-hidden border-2 border-gray-100 dark:border-gray-700 shadow-sm">
                <img src="https://picsum.photos/100/100" alt="User Avatar" className="w-full h-full object-cover" />
            </div>
        </div>
      </div>
    </header>
  );
};
