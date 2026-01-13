
import React, { useState, useMemo } from 'react';
import { Header } from './components/Header';
import { MainContent } from './components/MainContent';
import type { MenuItem } from './types';
import { BookOpenIcon, DesktopComputerIcon, UsersIcon, AcademicCapIcon, ClipboardListIcon, CameraIcon, CheckCircleIcon } from './components/Icons';

const App: React.FC = () => {
  // Sidebar state removed as requested
  
  const menuItems: MenuItem[] = useMemo(() => [
    { id: 'kho-hoc-lieu', label: 'Kho học liệu', icon: <BookOpenIcon className="w-6 h-6" /> },
    { id: 'lms', label: 'LMS', icon: <DesktopComputerIcon className="w-6 h-6" /> },
    { id: 'so-dang-bo-hs', label: 'Sổ đăng bộ học sinh', icon: <UsersIcon className="w-6 h-6" /> },
    { id: 'so-dang-bo-gv', label: 'Sổ đăng bộ giáo viên', icon: <AcademicCapIcon className="w-6 h-6" /> },
    { id: 'so-ghi-diem', label: 'Sổ ghi điểm tiểu học', icon: <ClipboardListIcon className="w-6 h-6" /> },
    { id: 'camera-ai', label: 'Cập nhật khuôn mặt', icon: <CameraIcon className="w-6 h-6" /> },
    { id: 'diem-danh', label: 'Điểm danh học sinh', icon: <CheckCircleIcon className="w-6 h-6" /> },
  ], []);

  const [activeMenuItem, setActiveMenuItem] = useState<MenuItem>(menuItems[0]);

  return (
    <div className="flex flex-col min-h-screen bg-gray-100 dark:bg-gray-800 font-sans text-base">
      {/* Sidebar removed */}

      <Header 
        title={activeMenuItem.label}
      />
      
      <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-6 py-8 max-w-[1920px]">
          <MainContent activeMenuItem={activeMenuItem} />
        </div>
      </main>
    </div>
  );
};

export default App;
