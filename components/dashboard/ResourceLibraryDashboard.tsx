
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { InformationCircleIcon, WarningIcon, CheckCircleIcon, CloudDownloadIcon, ChevronLeftIcon, ChevronRightIcon } from '../Icons';

// --- TYPE DEFINITIONS ---
type MainView = 'dashboard' | 'teachers_detail' | 'units_detail' | 'resource_types_detail' | 'approved_school_detail' | 'approved_department_detail';
type Tab = 'overview' | 'analysis' | 'leaderboard';
type TeacherSortKey = 'name' | 'departmentName' | 'value' | 'gradeSubject';
type ApprovalScope = 'school' | 'department';
type TimeRange = 'month' | 'week';
type GradeFilter = 'All' | '6' | '7' | '8' | '9';
type NavigationSource = 'leaderboard' | 'list' | 'approved';

interface StatCard {
  title: string;
  value: string;
  icon: string; // SVG path
  color: 'blue' | 'green' | 'purple' | 'yellow';
  change?: string;
  changeType?: 'increase' | 'decrease';
  progress?: { current: number; total: number; percent: number }; // For teacher contribution
  action?: MainView;
  tooltipRule?: string;
}

interface ApprovalStatus {
  status: 'Approved' | 'Pending' | 'Rejected';
  count: number;
}

interface DataPoint {
  label: string;
  value: number;
}

interface UnitLeaderboardItem {
  id: string;
  name: string;
  value: number;
}

interface FullTeacherInfo {
  id: string; // Added ID for drill-down
  name: string;
  departmentId: string;
  departmentName: string;
  gradeSubject: string;
  value: number;
}

interface TeacherContribution {
  name: string;
  count: number;
}

interface DepartmentContribution {
  name: string;
  total: number;
  teachers: TeacherContribution[];
}

interface MonthlyContributionDetail {
  label: string;
  total: number;
  departments: DepartmentContribution[];
}

interface ResourceTypeData {
    name: string;
    count: number;
    color: string;
    iconPath: string;
}

interface ResourceItem {
    id: string;
    title: string;
    program: string; // CTGDPT 2018 or 2006
    grade: string;
    unitLevel1: string; // Chương/Chủ đề
    unitLevel2: string; // Bài
    requirements: string; // Yêu cầu cần đạt
}

// --- MOCK DATA GENERATION ---
const DEPARTMENTS = [
    { id: 'TO-TOAN', name: 'Tổ Toán - Tin' },
    { id: 'TO-VAN', name: 'Tổ Ngữ Văn' },
    { id: 'TO-KHTN', name: 'Tổ Khoa học Tự nhiên' }, 
    { id: 'TO-KHXH', name: 'Tổ Khoa học Xã hội' },
    { id: 'TO-NN', name: 'Tổ Ngoại Ngữ' },
    { id: 'TO-TC', name: 'Tổ Thể chất - Nghệ thuật' }
];

const DEPT_SUBJECT_MAP: Record<string, string[]> = {
    'TO-TOAN': ['Toán', 'Tin học'],
    'TO-VAN': ['Ngữ văn'],
    'TO-KHTN': ['KHTN', 'Vật lí', 'Hóa học', 'Sinh học'],
    'TO-KHXH': ['Lịch sử & Địa lí', 'GDCD', 'Lịch sử', 'Địa lí'],
    'TO-NN': ['Tiếng Anh'],
    'TO-TC': ['GDTC', 'Âm nhạc', 'Mĩ thuật', 'Công nghệ']
};

const RESOURCE_TYPES_DETAIL: ResourceTypeData[] = [
    { name: 'Hình ảnh', count: 500, color: '#3B82F6', iconPath: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { name: 'Video', count: 300, color: '#EF4444', iconPath: 'M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z' },
    { name: 'Tài liệu', count: 400, color: '#6B7280', iconPath: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
    { name: 'Tương tác - AI', count: 150, color: '#8B5CF6', iconPath: 'M13 10V3L4 14h7v7l9-11h-7z' },
    { name: 'Tương tác - H5P', count: 200, color: '#F59E0B', iconPath: 'M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11' },
    { name: 'Âm thanh', count: 100, color: '#10B981', iconPath: 'M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z' },
    { name: 'Thí nghiệm ảo', count: 79, color: '#EC4899', iconPath: 'M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z' }
];

const unitData = DEPARTMENTS.map(dept => {
    if (dept.id === 'TO-TC') {
        return { id: dept.id, name: dept.name, value: 0 };
    }
    return {
        id: dept.id,
        name: dept.name,
        value: Math.floor(Math.random() * 300) + 10
    };
}).sort((a,b) => b.value - a.value);

const contributingUnitsCount = unitData.filter(u => u.value > 0).length;
const totalUnitsCount = DEPARTMENTS.length;
const participationRate = Math.round((contributingUnitsCount / totalUnitsCount) * 100);

const TOTAL_TEACHERS_COUNT = 80;
const TEACHERS_CONTRIBUTING_COUNT = 52; // Mock value as per requirement

const STAT_CARDS_DATA: StatCard[] = [
  { 
      title: 'Tổng số học liệu', 
      value: '1,729', 
      icon: 'M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10', 
      color: 'blue', 
      change: '+45 so với tháng trước', 
      changeType: 'increase', 
      action: 'resource_types_detail',
      tooltipRule: 'Tổng số lượng học liệu số hiện có trong kho dữ liệu.'
  },
  { 
      title: 'Giáo viên đóng góp', 
      value: TEACHERS_CONTRIBUTING_COUNT.toString(), 
      icon: 'M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z', 
      color: 'purple', 
      progress: {
          current: TEACHERS_CONTRIBUTING_COUNT,
          total: TOTAL_TEACHERS_COUNT,
          percent: Math.round((TEACHERS_CONTRIBUTING_COUNT / TOTAL_TEACHERS_COUNT) * 100)
      },
      action: 'teachers_detail', 
      tooltipRule: 'Số lượng giáo viên đã tham gia đóng góp học liệu.'
  },
  { 
      title: 'Học liệu được duyệt cấp trường', 
      value: '1,652', 
      icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z', 
      color: 'green', 
      change: '+32 so với tháng trước', 
      changeType: 'increase',
      action: 'approved_school_detail',
      tooltipRule: "Số lượng học liệu đã được duyệt cấp trường."
  },
  { 
      title: 'Học liệu được duyệt cấp Sở', 
      value: '450', 
      icon: 'M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z', 
      color: 'yellow', 
      change: `+5 so với tháng trước`, 
      changeType: 'increase', 
      action: 'approved_department_detail',
      tooltipRule: 'Số lượng học liệu chất lượng cao đã duyệt cấp Sở.'
  }
];

const APPROVAL_STATUS_DATA: ApprovalStatus[] = [
  { status: 'Approved', count: 1652 },
  { status: 'Pending', count: 65 }, 
  { status: 'Rejected', count: 12 }
];

const DETAILED_CONTRIBUTIONS_DATA: MonthlyContributionDetail[] = [
    { label: 'Tháng 8', total: 120, departments: [] },
    { label: 'Tháng 9', total: 250, departments: [] },
    { label: 'Tháng 10', total: 300, departments: [] },
    { label: 'Tháng 11', total: 450, departments: [] }, 
    { label: 'Tháng 12', total: 200, departments: [] },
    { label: 'Tháng 1', total: 150, departments: [] },
    { label: 'Tháng 2', total: 180, departments: [] },
    { label: 'Tháng 3', total: 250, departments: [] } 
];

const MATERIALS_BY_SUBJECT_DATA: DataPoint[] = [
    { label: 'Toán', value: 450 }, { label: 'Ngữ văn', value: 380 }, { label: 'Tiếng Anh', value: 320 },
    { label: 'KHTN', value: 290 }, { label: 'Lịch sử & Địa lí', value: 150 }, { label: 'Tin học', value: 120 },
    { label: 'GDCD', value: 80 }, { label: 'Công nghệ', value: 75 }, { label: 'Âm nhạc/Mĩ thuật', value: 60 },
    { label: 'GDTC', value: 45 }
];

const MATERIALS_BY_GRADE_DATA: DataPoint[] = [
    { label: 'Khối 6', value: 580 },
    { label: 'Khối 7', value: 520 },
    { label: 'Khối 8', value: 350 },
    { label: 'Khối 9', value: 280 }
];

const originalUnitMap = new Map<string, string>(unitData.map(u => [u.id, u.name]));

const generateGradeSubject = (deptId: string): string => {
    const subjects = DEPT_SUBJECT_MAP[deptId] || ['Khác'];
    const subject = subjects[Math.floor(Math.random() * subjects.length)];
    const grade = 6 + Math.floor(Math.random() * 4); 
    return `Khối ${grade} - Môn ${subject}`;
};

// Helper to flip "Khối X - Môn Y" to "Môn Y - Khối X"
const formatGradeSubject = (gs: string): string => {
    const parts = gs.split(' - ');
    if (parts.length === 2) {
        return `${parts[1]} - ${parts[0]}`;
    }
    return gs;
};

const generateMockResources = (count: number, teacherGradeSubject: string): ResourceItem[] => {
    const parts = teacherGradeSubject.split(' - ');
    const subject = parts.length > 1 ? parts[1] : 'Môn học';

    return Array.from({ length: count }, (_, i) => ({
        id: `res-${i}`,
        title: `Bài giảng điện tử - Bài ${i + 1}`,
        program: subject, 
        grade: parts[0] || 'Khối 6',
        unitLevel1: `Chủ đề ${Math.floor(i / 3) + 1}`,
        unitLevel2: `Bài ${i + 1}: Nội dung chi tiết bài học`,
        requirements: 'Nắm vững kiến thức cơ bản và vận dụng giải bài tập.'
    }));
};

const teacherData = [
  { id: 'gv1', name: 'Nguyễn Văn An', departmentId: 'TO-TOAN', value: 88, gradeSubject: 'Khối 9 - Môn Toán' },
  { id: 'gv2', name: 'Trần Thị Bích', departmentId: 'TO-VAN', value: 81, gradeSubject: 'Khối 8 - Môn Ngữ văn' },
  { id: 'gv3', name: 'Lê Minh Cường', departmentId: 'TO-KHTN', value: 75, gradeSubject: 'Khối 6 - Môn KHTN' },
  { id: 'gv4', name: 'Phạm Thuỳ Dung', departmentId: 'TO-NN', value: 72, gradeSubject: 'Khối 7 - Môn Tiếng Anh' },
  { id: 'gv5', name: 'Hoàng Quốc Việt', departmentId: 'TO-TOAN', value: 68, gradeSubject: 'Khối 8 - Môn Tin học' }
];

const TOP_CONTRIBUTING_UNITS_DATA: UnitLeaderboardItem[] = unitData;

const TOP_CONTRIBUTING_TEACHERS_DATA: FullTeacherInfo[] = teacherData.map(teacher => ({
  id: teacher.id,
  name: teacher.name,
  value: teacher.value,
  departmentId: teacher.departmentId,
  departmentName: originalUnitMap.get(teacher.departmentId) || 'Không xác định',
  gradeSubject: teacher.gradeSubject,
}));

const ALL_UNITS_DATA: UnitLeaderboardItem[] = TOP_CONTRIBUTING_UNITS_DATA;

const ALL_TEACHERS_DATA: FullTeacherInfo[] = [
    ...TOP_CONTRIBUTING_TEACHERS_DATA,
    ...Array.from({ length: 120 }, (_, i) => {
        const dept = DEPARTMENTS[Math.floor(Math.random() * DEPARTMENTS.length)];
        const isZeroUnit = dept.id === 'TO-TC';
        const hasContribution = isZeroUnit ? false : Math.random() > 0.3; 
        return { 
            id: `gv-gen-${i}`,
            name: `Giáo viên ${dept.name.split(' ')[1]} ${i + 6}`, 
            departmentId: dept.id, 
            departmentName: dept.name,
            gradeSubject: generateGradeSubject(dept.id),
            value: hasContribution ? Math.floor(Math.random() * 60) + 1 : 0
        };
    })
].sort((a, b) => b.value - a.value);

const InfoTooltip: React.FC<{ text: string }> = ({ text }) => {
    return (
        <div className="group/tooltip relative ml-2 inline-flex items-center z-50">
            <InformationCircleIcon className="h-5 w-5 text-red-500 hover:text-red-600 dark:text-red-400 dark:hover:text-red-300 cursor-help transition-colors" />
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-3 w-80 max-w-[90vw] p-3 bg-gray-900/95 backdrop-blur-sm text-white text-sm rounded-xl opacity-0 invisible group-hover/tooltip:opacity-100 group-hover/tooltip:visible transition-all duration-200 shadow-2xl border border-gray-700/50 text-left whitespace-normal pointer-events-none">
                <p className="font-medium text-sm text-white leading-snug">
                    {text}
                </p>
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-b-gray-900/95"></div>
            </div>
        </div>
    );
};

const TrophyIcon: React.FC<React.SVGProps<SVGSVGElement>> = (props) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" {...props}>
    <path fillRule="evenodd" d="M5.166 2.621v.858c-1.035.148-2.059.33-3.071.543a.75.75 0 00-.584.859 6.753 6.753 0 006.138 5.6 6.73 6.73 0 002.743 1.346A6.707 6.707 0 019.279 15H8.54c-1.036 0-1.875.84-1.875 1.875V19.5h-.75a2.25 2.25 0 00-2.25 2.25c0 .414.336.75.75.75h15a.75.75 0 00.75-.75 2.25 2.25 0 00-2.25-2.25h-.75v-2.625c0-1.036-.84-1.875-1.875-1.875h-.739a6.706 6.706 0 01-1.112-3.173 6.73 6.73 0 002.743-1.347 6.753 6.753 0 006.139-5.6.75.75 0 00-.585-.858 47.077 47.077 0 00-3.07-.543V2.62a.75.75 0 00-.658-.744 49.22 49.22 0 00-6.093-.377c-2.063 0-4.096.128-6.093.377a.75.75 0 00-.657.744zm0 2.629c0 1.196.312 2.32.857 3.294A5.266 5.266 0 013.16 5.337a45.6 45.6 0 012.006-.343v.256zm13.5 0v-.256c.674.1 1.343.214 2.006.343a5.265 5.265 0 01-2.863 3.207 6.72 6.72 0 00.857-3.294z" clipRule="evenodd" />
  </svg>
);

export const ResourceLibraryDashboard: React.FC = () => {
    const [mainView, setMainView] = useState<MainView>('dashboard');
    const [selectedTab, setSelectedTab] = useState<Tab>('overview');
    const [hoveredStatus, setHoveredStatus] = useState<ApprovalStatus['status'] | null>(null);
    const [unitSearchQuery, setUnitSearchQuery] = useState<string>('');
    const [teacherSearchQuery, setTeacherSearchQuery] = useState<string>('');
    const [teacherSortConfig, setTeacherSortConfig] = useState<{ key: TeacherSortKey, direction: 'asc' | 'desc' }>({ key: 'value', direction: 'desc' });
    const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
    const [approvalScope, setApprovalScope] = useState<ApprovalScope>('school');
    const [timeRange, setTimeRange] = useState<TimeRange>('month');
    const [selectedTeacherForDetail, setSelectedTeacherForDetail] = useState<FullTeacherInfo | null>(null);
    const [chartOffset, setChartOffset] = useState<number>(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [gradeFilter, setGradeFilter] = useState<GradeFilter>('All');
    const [navigationSource, setNavigationSource] = useState<NavigationSource>('list'); // Track where user came from
    const itemsPerPage = 10;
    
    // New state for simulate clean state and expanding warnings
    const [isCleanState, setIsCleanState] = useState(false);
    const [expandedWarning, setExpandedWarning] = useState<string | null>(null);
    const [dismissedWarnings, setDismissedWarnings] = useState<string[]>([]);

    // Scroll ref
    const lastScrollTime = useRef<number>(0);

    const statCards = STAT_CARDS_DATA;
    const approvalStatus = APPROVAL_STATUS_DATA;
    const detailedContributions = DETAILED_CONTRIBUTIONS_DATA;
    const materialsBySubject = MATERIALS_BY_SUBJECT_DATA;
    const materialsByGrade = MATERIALS_BY_GRADE_DATA;
    const topTeachers = TOP_CONTRIBUTING_TEACHERS_DATA;
    const allUnits = ALL_UNITS_DATA;
    const allTeachers = ALL_TEACHERS_DATA;

    useEffect(() => {
        setCurrentPage(1);
    }, [teacherSearchQuery]);

    const filteredUnits = useMemo(() => {
        const query = unitSearchQuery.toLowerCase();
        if (!query) return allUnits;
        return allUnits.filter(unit => 
            unit.name.toLowerCase().includes(query) || 
            unit.id.toLowerCase().includes(query)
        );
    }, [unitSearchQuery, allUnits]);

    const sortedAndFilteredTeachers = useMemo(() => {
        const query = teacherSearchQuery.toLowerCase();
        const { key, direction } = teacherSortConfig;

        let teachers = allTeachers;
        if (query) {
          teachers = teachers.filter(teacher =>
            teacher.name.toLowerCase().includes(query) ||
            teacher.departmentName.toLowerCase().includes(query) ||
            teacher.gradeSubject.toLowerCase().includes(query)
          );
        }

        return [...teachers].sort((a, b) => {
          const valA = a[key];
          const valB = b[key];
          let comparison = 0;
          if (typeof valA === 'number' && typeof valB === 'number') {
            comparison = valA - valB;
          } else {
            comparison = String(valA).localeCompare(String(valB));
          }
          return direction === 'asc' ? comparison : -comparison;
        });
    }, [teacherSearchQuery, teacherSortConfig, allTeachers]);

    const paginatedTeachers = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        return sortedAndFilteredTeachers.slice(startIndex, startIndex + itemsPerPage);
    }, [sortedAndFilteredTeachers, currentPage]);

    const totalPages = Math.ceil(sortedAndFilteredTeachers.length / itemsPerPage);

    const filteredSubjectData = useMemo(() => {
        if (gradeFilter === 'All') return materialsBySubject;
        // Mock filtering logic - reduce values based on grade selection to simulate real data
        return materialsBySubject.map(item => ({
            ...item,
            value: Math.floor(item.value * (0.15 + Math.random() * 0.2)) // rough percentage per grade
        }));
    }, [materialsBySubject, gradeFilter]);

    const maxSubjectValue = useMemo(() => Math.max(...filteredSubjectData.map(s => s.value)), [filteredSubjectData]);

    const getChartLabel = (index: number, range: TimeRange, offset: number) => {
         if (range === 'month') {
            // Mock logic to shift months
            const labels = detailedContributions.map(d => d.label);
            return labels[index] || `Tháng ${index + 1}`;
        } else {
             // Mock week logic
             // Current time reference
             const baseMonth = 9; // September
             const baseYear = 2025;
             const weekNum = (index % 4) + 1;
             
             // Simple mock to shift time based on offset
             let adjustedMonth = baseMonth - offset;
             let adjustedYear = baseYear;
             while(adjustedMonth < 1) {
                 adjustedMonth += 12;
                 adjustedYear -= 1;
             }
             
             return `Tuần ${weekNum} - T${adjustedMonth}`;
        }
    };

    const contributionsOverTime = useMemo(() => {
        // Generate mock data based on chartOffset
        const baseData = timeRange === 'week' 
            ? Array.from({length: 8}, (_, i) => ({ label: i.toString(), value: Math.floor(Math.random() * 60) + 20 }))
            : detailedContributions.map(month => ({ label: month.label, value: month.total }));

        // Apply visual offset simulation
        return baseData.map((d, i) => ({
            label: getChartLabel(i, timeRange, chartOffset),
            value: timeRange === 'month' ? d.value : Math.floor(Math.random() * 50) + 20 // Randomize weeks for demo
        }));
    }, [detailedContributions, timeRange, chartOffset]);

    const handleChartNavigate = (direction: 'prev' | 'next') => {
        if (direction === 'prev') {
            setChartOffset(prev => prev + 1);
        } else {
            setChartOffset(prev => Math.max(0, prev - 1));
        }
    };

    const handleChartWheel = (e: React.WheelEvent) => {
        if (timeRange === 'month') return;
        
        // Simple throttling to prevent rapid scrolling
        const now = Date.now();
        if (now - lastScrollTime.current < 100) return;
        lastScrollTime.current = now;

        // Detect scroll direction (up/left or down/right)
        if (e.deltaY < 0 || e.deltaX < 0) {
            handleChartNavigate('prev');
        } else {
            handleChartNavigate('next');
        }
    };

    const totalMaterials = useMemo(() => approvalStatus.reduce((acc, curr) => acc + curr.count, 0), [approvalStatus]);
    const maxGradeValue = useMemo(() => Math.max(...materialsByGrade.map(s => s.value)), [materialsByGrade]);
    
    const maxContributionValue = useMemo(() => {
        const values = contributionsOverTime.map(item => item.value);
        if (values.length === 0) return 100;
        const max = Math.max(...values);
        return Math.ceil(max / 100) * 100;
    }, [contributionsOverTime]);

    const donutChartSegments = useMemo(() => {
        const total = totalMaterials;
        if (total === 0) return [];
    
        const radius = 45;
        const circumference = 2 * Math.PI * radius;
        const colors: {[key in ApprovalStatus['status']]: string} = { 'Approved': '#10B981', 'Pending': '#F59E0B', 'Rejected': '#EF4444' };
        let accumulatedPercentage = 0;
    
        return approvalStatus.map(status => {
            const percentage = (status.count / total) * 100;
            const dashLength = (percentage / 100) * circumference;
            const rotation = accumulatedPercentage * 3.6;
            accumulatedPercentage += percentage;
            return {
              ...status,
              strokeDashArray: `${dashLength} ${circumference}`,
              transform: `rotate(${rotation}, 50, 50)`,
              color: colors[status.status]
            };
        });
    }, [totalMaterials, approvalStatus]);

    const donutDisplayText = useMemo(() => {
        if (hoveredStatus) {
            const statusData = approvalStatus.find(s => s.status === hoveredStatus);
            return { value: statusData?.count ?? 0, label: getVietnameseStatus(hoveredStatus) };
        }
        return { value: totalMaterials, label: 'Tổng cộng' };
    }, [hoveredStatus, totalMaterials, approvalStatus]);

    const lineChartPoints = useMemo(() => {
        const data = contributionsOverTime;
        const maxVal = maxContributionValue;
        if (!data.length || maxVal === 0) return [];
        return data.map((item, index) => ({ ...item, x: (index / (data.length - 1)) * 100, y: 98 - (item.value / maxVal) * 96 }));
    }, [contributionsOverTime, maxContributionValue]);
    
    const lineChartPath = useMemo(() => {
        if (lineChartPoints.length < 2) return '';
        return lineChartPoints.map((p, i) => (i === 0 ? 'M' : 'L') + `${p.x},${p.y}`).join(' ');
    }, [lineChartPoints]);
    
    const areaChartPath = useMemo(() => {
        if (!lineChartPath || lineChartPoints.length < 2) return '';
        return `${lineChartPath} L ${lineChartPoints[lineChartPoints.length - 1].x},100 L ${lineChartPoints[0].x},100 Z`;
    }, [lineChartPath, lineChartPoints]);

    const sortTeachers = (key: TeacherSortKey) => {
        setTeacherSortConfig(prev => {
            if (prev.key === key) {
                return { ...prev, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
            }
            return { key, direction: key === 'value' ? 'desc' : 'asc' };
        });
    };

    function getVietnameseStatus(status: ApprovalStatus['status']): string {
        switch (status) {
          case 'Approved': return 'Đã duyệt';
          case 'Pending': return 'Chờ duyệt';
          case 'Rejected': return 'Bị từ chối';
        }
    }

    const handleSendReminder = (key: string, targetDisplay: string) => {
        alert(`Gửi nhắc nhở thành công đến ${targetDisplay}!`);
        setDismissedWarnings(prev => [...prev, key]);
        if (expandedWarning === key) setExpandedWarning(null);
    };

    // Calculate dynamic lists for Warnings
    const zeroContribList = useMemo(() => allTeachers.filter(t => t.value === 0), [allTeachers]);
    
    // Mock inactive lists (make deterministic based on existing data for demo)
    const inactiveList = useMemo(() => allTeachers.slice(10, 22), [allTeachers]); // Mock 12 teachers
    
    // Mock pending approvals with counts
    const pendingApprovalList = useMemo(() => [
        { name: "Phạm Văn K", unit: "Tổ Toán - Tin", subject: "Môn Toán", count: 2 },
        { name: "Lê Thị M", unit: "Tổ Toán - Tin", subject: "Môn Tin học", count: 3 },
        { name: "Trần Văn N", unit: "Tổ Toán - Tin", subject: "Môn Toán", count: 4 }
    ], []);

    const totalPendingMaterials = useMemo(() => pendingApprovalList.reduce((acc, curr) => acc + curr.count, 0), [pendingApprovalList]);

    const renderDashboard = () => (
        <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
                {statCards.map(card => (
                    <div 
                        key={card.title}
                        onClick={() => card.action ? setMainView(card.action) : null}
                        className={`
                            bg-white dark:bg-gray-700 p-5 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 
                            flex flex-col justify-between min-h-[180px]
                            transition-all duration-300 group
                            ${card.action ? 'cursor-pointer hover:shadow-xl hover:border-indigo-400 dark:hover:border-indigo-500 hover:-translate-y-1' : ''}
                        `}>
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <div className="flex items-center mb-2">
                                    <p className="text-sm font-bold text-slate-600 dark:text-gray-300">{card.title}</p>
                                    {card.tooltipRule && <InfoTooltip text={card.tooltipRule} />}
                                </div>
                                <p className="text-3xl font-extrabold text-slate-800 dark:text-white mt-1">{card.value}</p>
                            </div>
                            <div className={`rounded-xl p-3
                                ${card.color === 'blue' ? 'bg-blue-100 dark:bg-blue-900/30' : ''}
                                ${card.color === 'green' ? 'bg-green-100 dark:bg-green-900/30' : ''}
                                ${card.color === 'purple' ? 'bg-purple-100 dark:bg-purple-900/30' : ''}
                                ${card.color === 'yellow' ? 'bg-yellow-100 dark:bg-yellow-900/30' : ''}
                            `}>
                                <svg className={`h-8 w-8 
                                    ${card.color === 'blue' ? 'text-blue-600 dark:text-blue-400' : ''}
                                    ${card.color === 'green' ? 'text-green-600 dark:text-green-400' : ''}
                                    ${card.color === 'purple' ? 'text-purple-600 dark:text-purple-400' : ''}
                                    ${card.color === 'yellow' ? 'text-yellow-600 dark:text-yellow-400' : ''}
                                `} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={card.icon} />
                                </svg>
                            </div>
                        </div>

                        <div className="flex items-end justify-between mt-auto w-full">
                            {card.change && !card.progress && (
                                <div className={`flex items-center text-sm font-medium ${card.changeType === 'increase' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                                    {card.changeType === 'increase' && (
                                        <svg className="h-5 w-5 mr-1.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M5.22 14.78a.75.75 0 001.06 0l7.22-7.22v5.69a.75.75 0 001.5 0v-7.5a.75.75 0 00-.75-.75h-7.5a.75.75 0 000 1.5h5.69l-7.22 7.22a.75.75 0 000 1.06z" clipRule="evenodd" />
                                        </svg>
                                    )}
                                    <span>{card.change}</span>
                                </div>
                            )}

                            {card.progress && (
                                <div className="w-full flex items-end gap-3">
                                    <div className="flex-1">
                                        <div className="flex justify-between mb-1">
                                            <span className="text-xs font-semibold text-slate-500 dark:text-gray-400">{card.progress.percent}% giáo viên</span>
                                            <span className="text-xs font-bold text-slate-700 dark:text-gray-300">{card.progress.current}/{card.progress.total}</span>
                                        </div>
                                        <div className="w-full bg-slate-100 dark:bg-gray-600 rounded-full h-2.5">
                                            <div 
                                                className={`h-2.5 rounded-full ${card.color === 'purple' ? 'bg-purple-600' : 'bg-blue-600'}`} 
                                                style={{ width: `${card.progress.percent}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                    {card.action && (
                                        <button className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full flex items-center group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/50 transition-colors shrink-0">
                                            Xem chi tiết
                                            <svg className="w-3 h-3 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
                                    )}
                                </div>
                            )}
                            
                            {card.action && !card.progress && (
                                <button className="ml-auto text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full flex items-center group-hover:bg-indigo-100 dark:group-hover:bg-indigo-900/50 transition-colors">
                                    Xem chi tiết
                                    <svg className="w-3 h-3 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Tab Navigation */}
            <div className="mb-8">
                <div className="border-b border-slate-200 dark:border-gray-700">
                    <nav className="-mb-0.5 flex space-x-6" aria-label="Tabs">
                        {[
                            { id: 'overview', label: 'Tổng quan' },
                            { id: 'analysis', label: 'Phân tích môn/khối' },
                            { id: 'leaderboard', label: 'Thi đua Giáo viên' }
                        ].map(tab => (
                            <button 
                                key={tab.id}
                                onClick={() => setSelectedTab(tab.id as Tab)} 
                                className={`whitespace-nowrap py-4 px-3 border-b-2 font-bold text-base transition-colors duration-200 focus:outline-none
                                    ${selectedTab === tab.id 
                                        ? 'border-indigo-500 text-indigo-700 dark:text-indigo-400' 
                                        : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:border-gray-600'}
                                `}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </nav>
                </div>
            </div>

             {/* Tab Content */}
             {selectedTab === 'overview' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-in">
                    <div className="lg:col-span-2">
                        <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                                <div className="flex items-center">
                                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">Tiến trình đóng góp học liệu</h3>
                                    <InfoTooltip text="Thống kê số lượng học liệu mới được tải lên theo thời gian." />
                                </div>
                                <div className="flex items-center gap-3">
                                    {timeRange === 'week' && (
                                        <div className="flex items-center border border-slate-200 dark:border-gray-600 rounded-lg p-0.5 bg-slate-50 dark:bg-gray-800">
                                            <button onClick={() => handleChartNavigate('prev')} className="p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md text-slate-500 dark:text-gray-400 transition-colors">
                                                <ChevronLeftIcon className="w-4 h-4" />
                                            </button>
                                            <span className="text-xs font-semibold text-slate-400 mx-1">|</span>
                                            <button onClick={() => handleChartNavigate('next')} className={`p-1.5 hover:bg-white dark:hover:bg-gray-700 rounded-md text-slate-500 dark:text-gray-400 transition-colors ${chartOffset === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} disabled={chartOffset === 0}>
                                                <ChevronRightIcon className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                    <div className="bg-slate-100 dark:bg-gray-800 p-1 rounded-lg flex border border-slate-200 dark:border-gray-600">
                                        <button 
                                            onClick={() => { setTimeRange('month'); setChartOffset(0); }}
                                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                                                timeRange === 'month' 
                                                ? 'bg-white dark:bg-gray-600 text-indigo-600 shadow-sm' 
                                                : 'text-slate-500 hover:text-slate-700 dark:text-gray-400'
                                            }`}
                                        >
                                            Tháng
                                        </button>
                                        <button 
                                            onClick={() => { setTimeRange('week'); setChartOffset(0); }}
                                            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                                                timeRange === 'week' 
                                                ? 'bg-white dark:bg-gray-600 text-indigo-600 shadow-sm' 
                                                : 'text-slate-500 hover:text-slate-700 dark:text-gray-400'
                                            }`}
                                        >
                                            Tuần
                                        </button>
                                    </div>
                                </div>
                            </div>
                            <div 
                                className={`h-[350px] relative ${timeRange === 'week' ? 'cursor-ew-resize' : ''}`}
                                onWheel={handleChartWheel}
                            >
                                <div className="absolute top-0 left-0 h-full w-full flex flex-col justify-between pointer-events-none pr-4">
                                    {[4,3,2,1,0].map((multiplier) => (
                                        <div key={multiplier} className="flex items-center">
                                            <span className="text-xs font-semibold text-slate-400 w-10 text-right pr-2">{Math.round(maxContributionValue / 4 * multiplier)}</span>
                                            <div className="flex-1 border-b border-dashed border-slate-200 dark:border-gray-600"></div>
                                        </div>
                                    ))}
                                </div>
                                <div className="absolute top-0 left-[50px] right-0 bottom-[30px]">
                                    <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute top-0 left-0 overflow-visible pointer-events-none">
                                        <defs>
                                            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                                                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
                                            </linearGradient>
                                        </defs>
                                        <path d={areaChartPath} fill="url(#areaGradient)" vectorEffect="non-scaling-stroke" />
                                        <path d={lineChartPath} fill="none" stroke="#3b82f6" strokeWidth="3" vectorEffect="non-scaling-stroke" />
                                        {/* Render Text Labels on top of points */}
                                        {lineChartPoints.map((point, index) => (
                                            <g key={index}>
                                                <text 
                                                    x={`${point.x}%`} 
                                                    y={`${point.y - 5}%`} 
                                                    textAnchor="middle" 
                                                    className="fill-slate-700 dark:fill-gray-300 text-[1.8px] font-bold"
                                                >
                                                    {point.value}
                                                </text>
                                            </g>
                                        ))}
                                    </svg>
                                    {lineChartPoints.map(point => (
                                        <div key={point.label} className="absolute group pointer-events-auto" style={{ left: `${point.x}%`, top: `${point.y}%`, transform: 'translate(-50%, -50%)' }}>
                                            <div className="w-6 h-6 flex items-center justify-center cursor-pointer">
                                                <div className="w-2.5 h-2.5 bg-white ring-4 ring-blue-600 rounded-full transition-all duration-300 group-hover:w-3.5 group-hover:h-3.5 shadow-lg"></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <div className="absolute bottom-0 left-[50px] right-0 h-[30px] flex justify-between items-start pointer-events-none">
                                    {contributionsOverTime.map(item => (
                                        <div key={item.label} className="flex flex-col items-center w-full">
                                            <span className="text-[10px] font-semibold text-slate-600 dark:text-gray-300 text-center leading-tight px-1">{item.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-1">
                        <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 h-full flex flex-col">
                            <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center">
                                    <h3 className="text-xl font-bold text-slate-800 dark:text-white">Trạng thái phê duyệt</h3>
                                    <InfoTooltip text="Tỷ trọng các trạng thái kiểm duyệt của học liệu số." />
                                </div>
                            </div>
                            
                            {/* Toggle Scope */}
                            <div className="flex justify-center mb-6">
                                <div className="bg-slate-100 dark:bg-gray-800 p-1 rounded-lg inline-flex border border-slate-200 dark:border-gray-600">
                                    <button 
                                        onClick={() => setApprovalScope('school')}
                                        className={`px-4 py-2 text-sm font-bold rounded-md transition-all duration-200 ${
                                            approvalScope === 'school' 
                                            ? 'bg-white dark:bg-gray-600 text-indigo-700 dark:text-indigo-300 shadow-sm ring-1 ring-black/5' 
                                            : 'text-slate-500 dark:text-gray-400 hover:text-slate-700 dark:hover:text-gray-200'
                                        }`}
                                    >
                                        Phạm vi Trường
                                    </button>
                                    <button 
                                        onClick={() => setApprovalScope('department')}
                                        className={`px-4 py-2 text-sm font-bold rounded-md transition-all duration-200 ${
                                            approvalScope === 'department' 
                                            ? 'bg-white dark:bg-gray-600 text-indigo-700 dark:text-indigo-300 shadow-sm ring-1 ring-black/5' 
                                            : 'text-slate-500 dark:text-gray-400 hover:text-slate-700 dark:hover:text-gray-200'
                                        }`}
                                    >
                                        Phạm vi Sở
                                    </button>
                                </div>
                            </div>

                            {approvalScope === 'school' ? (
                                <div className="flex-1 flex flex-col justify-center">
                                    <div className="flex justify-center items-center my-6 relative w-48 h-48 mx-auto">
                                        <svg className="w-full h-full" viewBox="0 0 100 100">
                                            <circle cx="50" cy="50" r="45" fill="none" stroke="#e5e7eb" strokeWidth="10" className="dark:stroke-gray-600"></circle>
                                            <g transform="rotate(-90, 50, 50)">
                                                {donutChartSegments.map(segment => (
                                                    <circle 
                                                        key={segment.status}
                                                        cx="50" cy="50" r="45" fill="none" 
                                                        stroke={segment.color}
                                                        strokeWidth="10"
                                                        strokeDasharray={segment.strokeDashArray}
                                                        transform={segment.transform}
                                                        className="transition-all duration-300 cursor-pointer hover:stroke-width-[12]"
                                                        onMouseEnter={() => setHoveredStatus(segment.status)}
                                                        onMouseLeave={() => setHoveredStatus(null)}
                                                    />
                                                ))}
                                            </g>
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                            <span className="text-3xl font-extrabold text-slate-800 dark:text-white transition-all duration-200">{donutDisplayText.value.toLocaleString()}</span>
                                            <span className="text-xs font-semibold text-slate-500 dark:text-gray-400 transition-all duration-200 mt-1 uppercase tracking-wide">{donutDisplayText.label}</span>
                                        </div>
                                    </div>
                                    <div className="space-y-3 mt-auto">
                                        {approvalStatus.map(status => (
                                            <div key={status.status} className="flex justify-between items-center text-sm p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-gray-600/50 transition-colors">
                                                <div className="flex items-center">
                                                    <span className={`w-3 h-3 rounded-full mr-3 
                                                        ${status.status === 'Approved' ? 'bg-emerald-500 shadow-lg shadow-emerald-200' : ''}
                                                        ${status.status === 'Pending' ? 'bg-amber-500 shadow-lg shadow-amber-200' : ''}
                                                        ${status.status === 'Rejected' ? 'bg-red-500 shadow-lg shadow-red-200' : ''}
                                                    `}></span>
                                                    <span className="text-slate-700 dark:text-gray-200 font-semibold">{getVietnameseStatus(status.status)}</span>
                                                </div>
                                                <span className="font-bold text-lg text-slate-800 dark:text-white">{status.count.toLocaleString()}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                                    <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-full mb-4">
                                        <WarningIcon className="w-10 h-10 text-orange-400" />
                                    </div>
                                    <p className="font-bold text-base text-slate-700 dark:text-gray-200 mb-2">Chưa có dữ liệu đồng bộ</p>
                                    <p className="text-sm text-slate-500 dark:text-gray-400 mb-6 max-w-[220px]">
                                        Để dữ liệu được đồng bộ lên cấp Sở, Thầy/Cô tổ trưởng chuyên môn cần duyệt học liệu lên cấp Trường.
                                    </p>
                                    <button className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-lg shadow-md transition-all active:scale-95 flex items-center">
                                        <InformationCircleIcon className="w-4 h-4 mr-2" />
                                        Gửi nhắc nhở
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
             )}

             {selectedTab === 'analysis' && (
                <div className="animate-fade-in space-y-8">
                    <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                            <div className="flex items-center">
                                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Phân bố học liệu theo Môn học</h3>
                                <InfoTooltip text="Biểu đồ phân bố học liệu theo từng môn học để phát hiện môn nào đang thiếu học liệu." />
                            </div>
                            <div className="bg-slate-100 dark:bg-gray-800 p-1 rounded-lg flex border border-slate-200 dark:border-gray-600 overflow-x-auto">
                                {[
                                    { id: 'All', label: 'Tất cả' },
                                    { id: '6', label: 'Khối 6' },
                                    { id: '7', label: 'Khối 7' },
                                    { id: '8', label: 'Khối 8' },
                                    { id: '9', label: 'Khối 9' }
                                ].map((grade) => (
                                    <button
                                        key={grade.id}
                                        onClick={() => setGradeFilter(grade.id as GradeFilter)}
                                        className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all whitespace-nowrap ${
                                            gradeFilter === grade.id
                                            ? 'bg-white dark:bg-gray-600 text-indigo-600 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-700 dark:text-gray-400'
                                        }`}
                                    >
                                        {grade.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-4">
                            {filteredSubjectData.map(item => (
                                <div key={item.label} className="w-full">
                                    <div className="flex justify-between mb-1.5 text-sm">
                                        <span className="font-semibold text-slate-700 dark:text-gray-300">{item.label}</span>
                                        <span className="font-bold text-slate-600 dark:text-gray-400">{item.value.toLocaleString()}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 dark:bg-gray-600 rounded-full h-3">
                                        <div className="bg-purple-600 h-3 rounded-full shadow-md" style={{ width: `${(item.value / maxSubjectValue) * 100}%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500">
                        <div className="flex items-center mb-6">
                            <h3 className="text-xl font-bold text-slate-800 dark:text-white">Phân bố học liệu theo Khối lớp</h3>
                            <InfoTooltip text="Phân bố học liệu theo khối lớp (6, 7, 8, 9). Giúp cân đối học liệu giữa các khối." />
                        </div>
                        <div className="space-y-4">
                            {materialsByGrade.map((item, i) => (
                                <div key={item.label} className="w-full">
                                    <div className="flex justify-between mb-1.5 text-sm">
                                        <span className="font-semibold text-slate-700 dark:text-gray-300">{item.label}</span>
                                        <span className="font-bold text-slate-600 dark:text-gray-400">{item.value.toLocaleString()}</span>
                                    </div>
                                    <div className="w-full bg-slate-200 dark:bg-gray-600 rounded-full h-3">
                                        <div className={`h-3 rounded-full shadow-md
                                            ${i < 2 ? 'bg-teal-500' : ''}
                                            ${i >= 2 ? 'bg-sky-500' : ''}
                                        `} style={{ width: `${(item.value / maxGradeValue) * 100}%` }}></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
             )}

             {selectedTab === 'leaderboard' && (
                <div className="flex flex-col gap-6 animate-fade-in">
                    <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center">
                                <h3 className="text-xl font-bold text-slate-800 dark:text-white">Bảng xếp hạng Giáo viên</h3>
                                <InfoTooltip text="Vinh danh các giáo viên có nhiều đóng góp nhất cho kho học liệu trường." />
                            </div>
                            <button className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md transition-colors text-sm font-bold">
                                <CloudDownloadIcon className="w-5 h-5 mr-2" />
                                Xuất Excel
                            </button>
                        </div>
                        <div className="overflow-x-auto">
                             <table className="w-full text-left border-separate border-spacing-y-4">
                                <thead>
                                    <tr className="bg-transparent text-slate-600 dark:text-gray-300 text-sm">
                                        <th className="py-2 px-4 font-bold w-[10%] text-center uppercase tracking-wider">Hạng</th>
                                        <th className="py-2 px-4 font-bold w-[40%] uppercase tracking-wider">Giáo viên</th>
                                        <th className="py-2 px-4 font-bold w-[20%] uppercase tracking-wider">Khối lớp – Môn học</th>
                                        <th className="py-2 px-4 font-bold w-[20%] text-center uppercase tracking-wider">Tổng số học liệu đã tải lên</th>
                                        <th className="py-2 px-4 font-bold w-[10%] text-center uppercase tracking-wider">Chi tiết</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topTeachers.map((teacher, i) => (
                                        <tr 
                                            key={i} 
                                            onClick={() => { 
                                                setSelectedTeacherForDetail(teacher); 
                                                setNavigationSource('leaderboard'); 
                                                setMainView('teachers_detail'); 
                                            }}
                                            className={`
                                                cursor-pointer transition-all duration-200 transform hover:-translate-y-1 hover:shadow-md
                                                ${i === 0 ? 'bg-yellow-50 hover:bg-yellow-100 dark:bg-yellow-900/20' : ''}
                                                ${i === 1 ? 'bg-slate-50 hover:bg-slate-100 dark:bg-slate-700/50' : ''}
                                                ${i === 2 ? 'bg-orange-50 hover:bg-orange-100 dark:bg-orange-900/20' : ''}
                                                ${i > 2 ? 'bg-white hover:bg-slate-50 dark:bg-gray-800 dark:hover:bg-gray-700' : ''}
                                            `}
                                        >
                                            <td className={`
                                                py-4 px-4 text-center align-middle rounded-l-xl border-y border-l
                                                ${i === 0 ? 'border-yellow-200 dark:border-yellow-700' : ''}
                                                ${i === 1 ? 'border-slate-200 dark:border-slate-600' : ''}
                                                ${i === 2 ? 'border-orange-200 dark:border-orange-700' : ''}
                                                ${i > 2 ? 'border-slate-100 dark:border-gray-700' : ''}
                                            `}>
                                                {i === 0 && <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-yellow-100 text-yellow-600 border-2 border-yellow-400 shadow-sm"><TrophyIcon className="w-6 h-6" /></div>}
                                                {i === 1 && <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-slate-200 text-slate-700 font-bold border-2 border-slate-400 shadow-sm text-lg">2</div>}
                                                {i === 2 && <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-orange-100 text-orange-800 font-bold border-2 border-orange-400 shadow-sm text-lg">3</div>}
                                                {i > 2 && <span className="text-slate-500 dark:text-gray-400 font-bold text-lg">{i + 1}</span>}
                                            </td>
                                            <td className={`
                                                py-4 px-4 border-y
                                                ${i === 0 ? 'border-yellow-200 dark:border-yellow-700' : ''}
                                                ${i === 1 ? 'border-slate-200 dark:border-slate-600' : ''}
                                                ${i === 2 ? 'border-orange-200 dark:border-orange-700' : ''}
                                                ${i > 2 ? 'border-slate-100 dark:border-gray-700' : ''}
                                            `}>
                                                <p className="font-bold text-slate-800 dark:text-white text-lg">{teacher.name}</p>
                                            </td>
                                            <td className={`
                                                py-4 px-4 text-slate-700 dark:text-gray-300 text-base border-y
                                                ${i === 0 ? 'border-yellow-200 dark:border-yellow-700' : ''}
                                                ${i === 1 ? 'border-slate-200 dark:border-slate-600' : ''}
                                                ${i === 2 ? 'border-orange-200 dark:border-orange-700' : ''}
                                                ${i > 2 ? 'border-slate-100 dark:border-gray-700' : ''}
                                            `}>{teacher.gradeSubject}</td>
                                            <td className={`
                                                py-4 px-4 text-center border-y
                                                ${i === 0 ? 'border-yellow-200 dark:border-yellow-700' : ''}
                                                ${i === 1 ? 'border-slate-200 dark:border-slate-600' : ''}
                                                ${i === 2 ? 'border-orange-200 dark:border-orange-700' : ''}
                                                ${i > 2 ? 'border-slate-100 dark:border-gray-700' : ''}
                                            `}>
                                                <span className={`font-bold py-1.5 px-4 rounded-full ${i === 0 ? 'text-yellow-800 bg-yellow-200 dark:bg-yellow-900/50 dark:text-yellow-200' : 'text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'}`}>
                                                    {teacher.value.toLocaleString()} học liệu số
                                                </span>
                                            </td>
                                            <td className={`
                                                py-4 px-4 text-center rounded-r-xl border-y border-r
                                                ${i === 0 ? 'border-yellow-200 dark:border-yellow-700' : ''}
                                                ${i === 1 ? 'border-slate-200 dark:border-slate-600' : ''}
                                                ${i === 2 ? 'border-orange-200 dark:border-orange-700' : ''}
                                                ${i > 2 ? 'border-slate-100 dark:border-gray-700' : ''}
                                            `}>
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedTeacherForDetail(teacher); 
                                                        setNavigationSource('leaderboard'); 
                                                        setMainView('teachers_detail'); 
                                                    }}
                                                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full inline-flex items-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors shadow-sm"
                                                >
                                                    Xem
                                                    <svg className="w-3 h-3 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                             </table>
                        </div>
                        <div className="mt-6 flex justify-center">
                            <button 
                                onClick={() => {
                                    setMainView('teachers_detail');
                                    setNavigationSource('list');
                                }}
                                className="px-6 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:hover:bg-indigo-900/50 dark:text-indigo-300 font-bold rounded-full transition-colors flex items-center shadow-sm border border-indigo-200 dark:border-indigo-800"
                            >
                                Xem tất cả
                                <svg className="w-4 h-4 ml-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>
                    </div>

                    {/* Needs Attention Section */}
                    {(() => {
                         const hasZeroContrib = zeroContribList.length > 0 && !dismissedWarnings.includes('zero');
                         const hasInactive = inactiveList.length > 0 && !dismissedWarnings.includes('inactive');
                         const hasPending = pendingApprovalList.length > 0 && !dismissedWarnings.includes('pending');
                         const hasWarnings = hasZeroContrib || hasInactive || hasPending;
                         
                         // Auto switch to clean state if no warnings are active
                         const showCleanState = isCleanState || !hasWarnings;

                         return (
                            <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
                                    <div className="flex items-center">
                                        <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg mr-3">
                                            <WarningIcon className="w-6 h-6 text-red-600 dark:text-red-400" />
                                        </div>
                                        <h3 className="text-xl font-bold text-slate-800 dark:text-white">Thông tin cần lưu ý</h3>
                                    </div>
                                    <button 
                                        onClick={() => setIsCleanState(!isCleanState)}
                                        className={`px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-all flex items-center ${
                                            showCleanState
                                            ? 'bg-green-600 text-white hover:bg-green-700' 
                                            : 'bg-white dark:bg-gray-600 text-slate-600 dark:text-gray-300 border border-slate-300 dark:border-gray-500 hover:bg-slate-50 dark:hover:bg-gray-500'
                                        }`}
                                    >
                                        {showCleanState ? (
                                            <>
                                                <CheckCircleIcon className="w-4 h-4 mr-2" />
                                                Trạng thái tốt
                                            </>
                                        ) : (
                                            <>
                                                <WarningIcon className="w-4 h-4 mr-2" />
                                                Giả lập: Trạng thái tốt
                                            </>
                                        )}
                                    </button>
                                </div>
                                
                                <div className="space-y-4">
                                    {showCleanState ? (
                                        <div className="flex flex-col items-center justify-center py-8 text-center bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded-xl animate-fade-in">
                                            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-4">
                                                <CheckCircleIcon className="w-10 h-10 text-green-600 dark:text-green-400" />
                                            </div>
                                            <h4 className="text-lg font-bold text-slate-800 dark:text-white mb-1">Chưa có thông tin cần lưu ý</h4>
                                            <p className="text-slate-600 dark:text-gray-300">Tất cả hoạt động đóng góp học liệu đang diễn ra thuận lợi.</p>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Warning 1: Zero Contributions */}
                                            {hasZeroContrib && (
                                                <div className="flex flex-col bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-xl transition-all duration-300 overflow-hidden">
                                                    <div 
                                                        onClick={() => zeroContribList.length > 1 && setExpandedWarning(expandedWarning === 'zero' ? null : 'zero')}
                                                        className={`flex flex-col md:flex-row md:items-center justify-between p-4 ${zeroContribList.length > 1 ? 'cursor-pointer hover:bg-red-100/50 dark:hover:bg-red-900/20' : ''} transition-colors`}
                                                    >
                                                        <div className="flex items-start mb-4 md:mb-0 pointer-events-none">
                                                            <div className="mt-1 mr-4">
                                                                <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-slate-800 dark:text-white text-base">Giáo viên chưa có đóng góp</h4>
                                                                <p className="text-slate-600 dark:text-gray-300 mt-1 text-sm">
                                                                    {zeroContribList.length === 1 ? (
                                                                        <>Hiện có giáo viên <span className="font-bold text-red-600 dark:text-red-400">{zeroContribList[0].name}</span> chưa tải lên bất kỳ học liệu nào trong năm học này.</>
                                                                    ) : (
                                                                        <>Hiện có <span className="font-bold text-red-600 dark:text-red-400">{zeroContribList.length}</span> giáo viên chưa tải lên bất kỳ học liệu nào trong năm học này.</>
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4 self-start md:self-auto ml-auto md:ml-0">
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleSendReminder('zero', 'Giáo viên chưa đóng góp');
                                                                }}
                                                                className="px-4 py-2 bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-200 border border-slate-300 dark:border-gray-600 rounded-lg font-bold text-sm hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm flex items-center justify-center shrink-0 whitespace-nowrap z-10"
                                                            >
                                                                <svg className="w-4 h-4 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                                </svg>
                                                                Gửi nhắc nhở
                                                            </button>
                                                            {zeroContribList.length > 1 && (
                                                                <div className={`text-slate-400 transform transition-transform duration-200 ${expandedWarning === 'zero' ? 'rotate-180' : ''}`}>
                                                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                                    </svg>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {zeroContribList.length > 1 && expandedWarning === 'zero' && (
                                                        <div className="px-4 pb-4 animate-fade-in cursor-default">
                                                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border-2 border-red-100 dark:border-red-900/50 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                {zeroContribList.map(t => (
                                                                    <div key={t.id} className="text-sm text-slate-700 dark:text-gray-300 flex items-center p-2.5 bg-slate-50 dark:bg-gray-700/50 rounded-lg border border-slate-200 dark:border-gray-600 hover:border-red-200 transition-colors">
                                                                        <span className="w-2 h-2 rounded-full bg-red-500 mr-2.5 flex-shrink-0"></span>
                                                                        <span className="font-medium">
                                                                            {t.name} <span className="text-slate-500 dark:text-gray-400 font-normal">({formatGradeSubject(t.gradeSubject)})</span>
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Warning 2: Inactive > 7 days */}
                                            {hasInactive && (
                                                <div className="flex flex-col bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 rounded-xl transition-all duration-300 overflow-hidden">
                                                    <div 
                                                        onClick={() => inactiveList.length > 1 && setExpandedWarning(expandedWarning === 'inactive' ? null : 'inactive')}
                                                        className={`flex flex-col md:flex-row md:items-center justify-between p-4 ${inactiveList.length > 1 ? 'cursor-pointer hover:bg-orange-100/50 dark:hover:bg-orange-900/20' : ''} transition-colors`}
                                                    >
                                                        <div className="flex items-start mb-4 md:mb-0 pointer-events-none">
                                                            <div className="mt-1 mr-4">
                                                                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-slate-800 dark:text-white text-base">Ngưng hoạt động trên 7 ngày</h4>
                                                                <p className="text-slate-600 dark:text-gray-300 mt-1 text-sm">
                                                                    {inactiveList.length === 1 ? (
                                                                        <>Hiện có giáo viên <span className="font-bold text-orange-600 dark:text-orange-400">{inactiveList[0].name}</span> chưa có hoạt động cập nhật học liệu trong <span className="font-bold text-orange-600 dark:text-orange-400">7 ngày</span> qua.</>
                                                                    ) : (
                                                                        <>Hiện có <span className="font-bold text-orange-600 dark:text-orange-400">{inactiveList.length}</span> giáo viên chưa có hoạt động cập nhật học liệu trong <span className="font-bold text-orange-600 dark:text-orange-400">7 ngày</span> qua.</>
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4 self-start md:self-auto ml-auto md:ml-0">
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleSendReminder('inactive', 'Giáo viên ngưng hoạt động > 7 ngày');
                                                                }}
                                                                className="px-4 py-2 bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-200 border border-slate-300 dark:border-gray-600 rounded-lg font-bold text-sm hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm flex items-center justify-center shrink-0 whitespace-nowrap z-10"
                                                            >
                                                                <svg className="w-4 h-4 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                                </svg>
                                                                Gửi nhắc nhở
                                                            </button>
                                                            {inactiveList.length > 1 && (
                                                                <div className={`text-slate-400 transform transition-transform duration-200 ${expandedWarning === 'inactive' ? 'rotate-180' : ''}`}>
                                                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                                    </svg>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {inactiveList.length > 1 && expandedWarning === 'inactive' && (
                                                        <div className="px-4 pb-4 animate-fade-in cursor-default">
                                                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border-2 border-orange-100 dark:border-orange-900/50 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                {inactiveList.map(t => (
                                                                    <div key={t.id} className="text-sm text-slate-700 dark:text-gray-300 flex items-center p-2.5 bg-slate-50 dark:bg-gray-700/50 rounded-lg border border-slate-200 dark:border-gray-600 hover:border-orange-200 transition-colors">
                                                                        <span className="w-2 h-2 rounded-full bg-orange-500 mr-2.5 flex-shrink-0"></span>
                                                                        <span className="font-medium">
                                                                            {t.name} <span className="text-slate-500 dark:text-gray-400 font-normal">({formatGradeSubject(t.gradeSubject)})</span>
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}

                                            {/* Warning 3: Pending Approvals */}
                                            {hasPending && (
                                                <div className="flex flex-col bg-yellow-50 dark:bg-yellow-900/10 border border-yellow-200 dark:border-yellow-800 rounded-xl transition-all duration-300 overflow-hidden">
                                                    <div 
                                                        onClick={() => pendingApprovalList.length > 1 && setExpandedWarning(expandedWarning === 'pending' ? null : 'pending')}
                                                        className={`flex flex-col md:flex-row md:items-center justify-between p-4 ${pendingApprovalList.length > 1 ? 'cursor-pointer hover:bg-yellow-100/50 dark:hover:bg-yellow-900/20' : ''} transition-colors`}
                                                    >
                                                        <div className="flex items-start mb-4 md:mb-0 pointer-events-none">
                                                            <div className="mt-1 mr-4">
                                                                <div className="w-2 h-2 rounded-full bg-yellow-500"></div>
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-slate-800 dark:text-white text-base">Học liệu chờ duyệt quá hạn</h4>
                                                                <p className="text-slate-600 dark:text-gray-300 mt-1 text-sm">
                                                                    {pendingApprovalList.length === 1 ? (
                                                                        <>Hiện có giáo viên <span className="font-bold text-yellow-600 dark:text-yellow-400">{pendingApprovalList[0].name}</span> ({pendingApprovalList[0].unit}) có <span className="font-bold">{pendingApprovalList[0].count}</span> học liệu chờ duyệt quá <span className="font-bold text-yellow-600 dark:text-yellow-400">7 ngày</span>.</>
                                                                    ) : (
                                                                        <>Hiện có <span className="font-bold text-yellow-600 dark:text-yellow-400">{pendingApprovalList.length}</span> giáo viên với tổng cộng <span className="font-bold text-yellow-600 dark:text-yellow-400">{totalPendingMaterials}</span> học liệu đang chờ duyệt cấp Trường quá <span className="font-bold text-yellow-600 dark:text-yellow-400">7 ngày</span>.</>
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center gap-4 self-start md:self-auto ml-auto md:ml-0">
                                                            <button 
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleSendReminder('pending', 'Các tổ trưởng bộ môn');
                                                                }}
                                                                className="px-4 py-2 bg-white dark:bg-gray-800 text-slate-700 dark:text-gray-200 border border-slate-300 dark:border-gray-600 rounded-lg font-bold text-sm hover:bg-slate-50 dark:hover:bg-gray-700 transition-colors shadow-sm flex items-center justify-center shrink-0 whitespace-nowrap z-10"
                                                            >
                                                                <svg className="w-4 h-4 mr-2 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                                                </svg>
                                                                Gửi nhắc nhở
                                                            </button>
                                                            {pendingApprovalList.length > 1 && (
                                                                <div className={`text-slate-400 transform transition-transform duration-200 ${expandedWarning === 'pending' ? 'rotate-180' : ''}`}>
                                                                    <svg className="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                                    </svg>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    {pendingApprovalList.length > 1 && expandedWarning === 'pending' && (
                                                        <div className="px-4 pb-4 animate-fade-in cursor-default">
                                                            <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border-2 border-yellow-100 dark:border-yellow-900/50 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                                                {pendingApprovalList.map((t, idx) => (
                                                                    <div key={idx} className="text-sm text-slate-700 dark:text-gray-300 flex items-center p-2.5 bg-slate-50 dark:bg-gray-700/50 rounded-lg border border-slate-200 dark:border-gray-600 hover:border-yellow-200 transition-colors">
                                                                        <span className="w-2 h-2 rounded-full bg-yellow-500 mr-2.5 flex-shrink-0"></span>
                                                                        <span className="font-medium flex-1">
                                                                            {t.name} <span className="text-slate-500 dark:text-gray-400 font-normal">({t.subject})</span>
                                                                        </span>
                                                                        <span className="ml-2 font-bold text-yellow-700 dark:text-yellow-400 bg-yellow-100 dark:bg-yellow-900/40 px-2 py-0.5 rounded text-xs whitespace-nowrap">
                                                                            {t.count} Học liệu
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            </div>
                         );
                    })()}
                </div>
             )}
        </div>
    );

    const renderResourceList = (teacher: FullTeacherInfo, title: string) => {
        // Mock resources based on selected teacher
        const resources = generateMockResources(teacher.value, teacher.gradeSubject);

        const handleBack = () => {
            setSelectedTeacherForDetail(null);
            if (navigationSource === 'leaderboard') {
                setMainView('dashboard');
            }
            // If source is 'list' or 'approved', we stay in the current mainView (teachers_detail or approved_..._detail)
            // but since selectedTeacherForDetail is null, it will render the list view again.
        };

        return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200 animate-fade-in">
                <main>
                     <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                            <button onClick={handleBack} className="mr-4 p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-slate-600 dark:text-gray-300">
                                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            </button>
                            <div>
                                <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{teacher.name}</h2>
                                <p className="text-sm text-slate-500 dark:text-gray-400 mt-1">{title} - {teacher.gradeSubject}</p>
                            </div>
                        </div>
                        <button className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md transition-colors text-sm font-bold">
                            <CloudDownloadIcon className="w-5 h-5 mr-2" />
                            Xuất Excel giáo viên này
                        </button>
                    </div>

                    <div className="bg-white dark:bg-gray-700 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 overflow-hidden">
                         <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 text-sm border-b-2 border-slate-300 dark:border-gray-500">
                                        <th className="py-3 px-2 font-bold w-[5%] text-center whitespace-nowrap">STT</th>
                                        <th className="py-3 px-2 font-bold w-[20%] whitespace-nowrap">Tiêu đề học liệu</th>
                                        <th className="py-3 px-2 font-bold w-[10%] whitespace-nowrap">Chương trình</th>
                                        <th className="py-3 px-2 font-bold w-[10%] whitespace-nowrap">Khối</th>
                                        <th className="py-3 px-2 font-bold w-[15%] whitespace-nowrap">Đơn vị kiến thức (C1)</th>
                                        <th className="py-3 px-2 font-bold w-[15%] whitespace-nowrap">Đơn vị kiến thức (C2)</th>
                                        <th className="py-3 px-2 font-bold w-[25%]">Yêu cầu cần đạt</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-gray-600">
                                    {resources.map((res, i) => (
                                        <tr key={res.id} className="hover:bg-slate-50 dark:hover:bg-gray-600/50 transition-colors">
                                            <td className="py-3 px-2 text-slate-500 dark:text-gray-400 font-bold text-center">{i + 1}</td>
                                            <td className="py-3 px-2 font-bold text-indigo-700 dark:text-indigo-400">{res.title}</td>
                                            <td className="py-3 px-2 text-slate-700 dark:text-gray-300">{res.program}</td>
                                            <td className="py-3 px-2 text-slate-700 dark:text-gray-300">{res.grade}</td>
                                            <td className="py-3 px-2 text-slate-700 dark:text-gray-300">{res.unitLevel1}</td>
                                            <td className="py-3 px-2 text-slate-700 dark:text-gray-300">{res.unitLevel2}</td>
                                            <td className="py-3 px-2 text-sm text-slate-600 dark:text-gray-400 italic">{res.requirements}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                         </div>
                    </div>
                </main>
            </div>
        )
    };

    const renderTeachersDetail = () => {
        if (selectedTeacherForDetail) {
            return renderResourceList(selectedTeacherForDetail, 'Chi tiết học liệu');
        }

        return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200">
                <main className="animate-fade-in">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                            <button onClick={() => setMainView('dashboard')} className="mr-4 p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-slate-600 dark:text-gray-300">
                                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            </button>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Danh sách Giáo viên đóng góp</h2>
                        </div>
                        <button className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md transition-colors text-sm font-bold">
                            <CloudDownloadIcon className="w-5 h-5 mr-2" />
                            Xuất Excel toàn trường
                        </button>
                    </div>
                    
                    <div className="mb-6">
                        <input 
                            onInput={(e) => setTeacherSearchQuery((e.target as HTMLInputElement).value)}
                            type="text" 
                            placeholder="Tìm kiếm giáo viên, khối, môn..." 
                            className="w-full px-5 py-3 text-base border-2 border-slate-300 dark:border-gray-600 rounded-xl focus:ring-4 focus:ring-blue-200 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition shadow-sm" 
                        />
                    </div>

                    <div className="bg-white dark:bg-gray-700 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 overflow-hidden flex flex-col h-full">
                        <div className="overflow-x-auto flex-1">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 text-sm border-b-2 border-slate-300 dark:border-gray-500">
                                        <th className="p-4 font-bold w-16 text-center">Hạng</th>
                                        <th className="p-4 font-bold cursor-pointer hover:text-blue-700 transition-colors" onClick={() => sortTeachers('name')}>
                                            Họ và Tên
                                            {teacherSortConfig.key === 'name' && (
                                                <span className="ml-2 inline-block font-extrabold">{teacherSortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                            )}
                                        </th>
                                        <th className="p-4 font-bold cursor-pointer hover:text-blue-700 transition-colors" onClick={() => sortTeachers('gradeSubject')}>
                                            Khối lớp - Môn học
                                            {teacherSortConfig.key === 'gradeSubject' && (
                                                <span className="ml-2 inline-block font-extrabold">{teacherSortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                            )}
                                        </th>
                                        <th className="p-4 font-bold cursor-pointer hover:text-blue-700 transition-colors text-center" onClick={() => sortTeachers('value')}>
                                            Tổng số học liệu đã tải lên
                                            {teacherSortConfig.key === 'value' && (
                                                <span className="ml-2 inline-block font-extrabold">{teacherSortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                                            )}
                                        </th>
                                        <th className="p-4 font-bold text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-gray-600">
                                    {paginatedTeachers.length > 0 ? (
                                        paginatedTeachers.map((teacher, i) => {
                                            const realIndex = (currentPage - 1) * itemsPerPage + i;
                                            return (
                                            <tr 
                                                key={i} 
                                                onClick={() => {
                                                    setSelectedTeacherForDetail(teacher);
                                                    setNavigationSource('list');
                                                }}
                                                className="hover:bg-slate-50 dark:hover:bg-gray-600/50 transition-colors cursor-pointer"
                                            >
                                                <td className="p-4 text-center align-middle">
                                                    {realIndex === 0 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-yellow-100 text-yellow-700 font-bold border border-yellow-300 shadow-sm">1</span>}
                                                    {realIndex === 1 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-100 text-gray-700 font-bold border border-gray-300 shadow-sm">2</span>}
                                                    {realIndex === 2 && <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 text-orange-800 font-bold border border-orange-300 shadow-sm">3</span>}
                                                    {realIndex > 2 && <span className="text-slate-500 dark:text-gray-400 font-bold text-base">{realIndex + 1}</span>}
                                                </td>
                                                <td className="p-4 font-bold text-slate-800 dark:text-white text-base">{teacher.name}</td>
                                                <td className="p-4 text-slate-700 dark:text-gray-300 text-base">{teacher.gradeSubject}</td>
                                                <td className="p-4 text-center">
                                                    <span className={`text-sm font-bold py-1.5 px-4 rounded-full shadow-sm ${teacher.value === 0 ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300' : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'}`}>
                                                        {teacher.value.toLocaleString()} học liệu số
                                                    </span>
                                                </td>
                                                <td className="p-4 text-center">
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation(); // Prevent double triggering
                                                            setSelectedTeacherForDetail(teacher);
                                                            setNavigationSource('list');
                                                        }}
                                                        className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full inline-flex items-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                                                    >
                                                        Xem chi tiết
                                                        <svg className="w-3 h-3 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        )})
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="p-8 text-center text-slate-500 dark:text-gray-400 text-base">
                                                Không tìm thấy giáo viên nào khớp với tìm kiếm.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                         {/* Pagination Controls */}
                         <div className="p-4 border-t border-slate-200 dark:border-gray-600 flex items-center justify-between">
                            <div className="text-sm text-slate-500 dark:text-gray-400">
                                Hiển thị <span className="font-bold">{paginatedTeachers.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> đến <span className="font-bold">{Math.min(currentPage * itemsPerPage, sortedAndFilteredTeachers.length)}</span> trong số <span className="font-bold">{sortedAndFilteredTeachers.length}</span> giáo viên
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1 rounded-md border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Trước
                                </button>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum = i + 1;
                                    if (totalPages > 5 && currentPage > 3) {
                                        pageNum = currentPage - 2 + i;
                                        if (pageNum > totalPages) pageNum = totalPages - 4 + i;
                                    }
                                    return (
                                        <button 
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`px-3 py-1 rounded-md text-sm font-bold transition-colors ${
                                                currentPage === pageNum 
                                                ? 'bg-indigo-600 text-white' 
                                                : 'border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-600'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                                <button 
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className="px-3 py-1 rounded-md border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    };

    const renderApprovedDetail = (scope: ApprovalScope) => {
        const title = scope === 'school' ? 'Học liệu được duyệt cấp trường' : 'Học liệu được duyệt cấp Sở';
        
        if (selectedTeacherForDetail) {
             return renderResourceList(selectedTeacherForDetail, title);
        }

        // Render Teachers List View
        return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200 animate-fade-in">
                <main>
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center">
                            <button onClick={() => setMainView('dashboard')} className="mr-4 p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-slate-600 dark:text-gray-300">
                                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                                </svg>
                            </button>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-white">{title}</h2>
                        </div>
                        <button className="flex items-center px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow-md transition-colors text-sm font-bold">
                            <CloudDownloadIcon className="w-5 h-5 mr-2" />
                            Xuất Excel danh sách giáo viên
                        </button>
                    </div>

                    <div className="bg-white dark:bg-gray-700 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 overflow-hidden flex flex-col h-full">
                        <div className="overflow-x-auto flex-1">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-slate-100 dark:bg-gray-800 text-slate-600 dark:text-gray-300 text-sm border-b-2 border-slate-300 dark:border-gray-500">
                                        <th className="py-3 px-4 font-bold w-[10%] text-center">STT</th>
                                        <th className="py-3 px-4 font-bold w-[30%]">Họ và Tên</th>
                                        <th className="py-3 px-4 font-bold w-[25%]">Khối lớp - Môn học</th>
                                        <th className="py-3 px-4 font-bold w-[20%] text-center">Tổng số học liệu đã được duyệt</th>
                                        <th className="py-3 px-4 font-bold w-[15%] text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-gray-600">
                                    {paginatedTeachers.map((teacher, i) => {
                                         const realIndex = (currentPage - 1) * itemsPerPage + i;
                                         return (
                                        <tr 
                                            key={teacher.id} 
                                            onClick={() => {
                                                setSelectedTeacherForDetail(teacher);
                                                setNavigationSource('approved');
                                            }}
                                            className="hover:bg-slate-50 dark:hover:bg-gray-600/50 transition-colors cursor-pointer"
                                        >
                                            <td className="py-3 px-4 text-slate-500 dark:text-gray-400 font-bold text-center text-base">{realIndex + 1}</td>
                                            <td className="py-3 px-4 font-bold text-slate-800 dark:text-white text-base">{teacher.name}</td>
                                            <td className="py-3 px-4 text-slate-700 dark:text-gray-300 text-base">{teacher.gradeSubject}</td>
                                            <td className="py-3 px-4 text-center">
                                                <span className={`text-sm font-bold py-1.5 px-4 rounded-full shadow-sm ${teacher.value === 0 ? 'text-red-700 bg-red-100 dark:bg-red-900/50 dark:text-red-300' : 'text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300'}`}>
                                                    {teacher.value.toLocaleString()} học liệu số
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <button 
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedTeacherForDetail(teacher);
                                                        setNavigationSource('approved');
                                                    }}
                                                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-3 py-1.5 rounded-full inline-flex items-center hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-colors"
                                                >
                                                    Xem chi tiết
                                                    <svg className="w-3 h-3 ml-1 transform group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </button>
                                            </td>
                                        </tr>
                                    )})}
                                </tbody>
                            </table>
                        </div>
                        {/* Pagination Controls */}
                         <div className="p-4 border-t border-slate-200 dark:border-gray-600 flex items-center justify-between">
                            <div className="text-sm text-slate-500 dark:text-gray-400">
                                Hiển thị <span className="font-bold">{paginatedTeachers.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> đến <span className="font-bold">{Math.min(currentPage * itemsPerPage, sortedAndFilteredTeachers.length)}</span> trong số <span className="font-bold">{sortedAndFilteredTeachers.length}</span> giáo viên
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1 rounded-md border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Trước
                                </button>
                                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                    let pageNum = i + 1;
                                    if (totalPages > 5 && currentPage > 3) {
                                        pageNum = currentPage - 2 + i;
                                        if (pageNum > totalPages) pageNum = totalPages - 4 + i;
                                    }
                                    return (
                                        <button 
                                            key={pageNum}
                                            onClick={() => setCurrentPage(pageNum)}
                                            className={`px-3 py-1 rounded-md text-sm font-bold transition-colors ${
                                                currentPage === pageNum 
                                                ? 'bg-indigo-600 text-white' 
                                                : 'border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 hover:bg-slate-100 dark:hover:bg-gray-600'
                                            }`}
                                        >
                                            {pageNum}
                                        </button>
                                    );
                                })}
                                <button 
                                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                    disabled={currentPage === totalPages || totalPages === 0}
                                    className="px-3 py-1 rounded-md border border-slate-300 dark:border-gray-600 text-slate-600 dark:text-gray-300 disabled:opacity-50 hover:bg-slate-100 dark:hover:bg-gray-600 transition-colors"
                                >
                                    Sau
                                </button>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        );
    };

    const renderUnitsDetail = () => (
        <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200">
            <main className="animate-fade-in">
                <div className="flex items-center mb-6">
                    <button onClick={() => setMainView('dashboard')} className="mr-4 p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-slate-600 dark:text-gray-300">
                        <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </button>
                    <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Danh sách Tổ chuyên môn</h2>
                </div>
                
                <div className="mb-6">
                    <input 
                        onInput={(e) => setUnitSearchQuery((e.target as HTMLInputElement).value)}
                        type="text" 
                        placeholder="Tìm kiếm theo tên tổ..." 
                        className="w-full px-5 py-3 text-base border-2 border-slate-300 dark:border-gray-600 rounded-xl focus:ring-4 focus:ring-blue-200 focus:border-blue-500 dark:bg-gray-700 dark:text-white transition shadow-sm" 
                    />
                </div>
                <div className="bg-white dark:bg-gray-700 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 overflow-hidden">
                    <ul className="divide-y divide-slate-200 dark:divide-gray-600">
                        {filteredUnits.length > 0 ? (
                            filteredUnits.map((unit, i) => (
                                <li key={unit.id} className="hover:bg-slate-50 dark:hover:bg-gray-600/50 transition-colors">
                                    <div className="p-4 flex items-center justify-between cursor-pointer" onClick={() => setExpandedUnitId(expandedUnitId === unit.id ? null : unit.id)}>
                                        <div className="flex items-center">
                                            <span className="text-slate-500 dark:text-gray-400 font-bold w-10 text-center text-base">{i + 1}</span>
                                            <div className="ml-4">
                                                <div className="flex items-center gap-3">
                                                    <p className="font-bold text-lg text-slate-800 dark:text-white">{unit.name}</p>
                                                    {unit.value > 0 ? (
                                                        <span className="px-2.5 py-0.5 text-[10px] uppercase font-extrabold tracking-wider text-green-700 bg-green-100 dark:bg-green-900/50 dark:text-green-300 rounded-full border border-green-200 dark:border-green-800">Đã đóng góp</span>
                                                    ) : (
                                                        <span className="px-2.5 py-0.5 text-[10px] uppercase font-extrabold tracking-wider text-slate-500 bg-slate-100 dark:bg-gray-600 dark:text-gray-300 rounded-full border border-slate-200 dark:border-gray-500">Chưa đóng góp</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center">
                                            <span className="text-sm font-bold text-blue-700 bg-blue-100 dark:bg-blue-900/50 dark:text-blue-300 py-1.5 px-4 rounded-full mr-4 shadow-sm">{unit.value.toLocaleString()} học liệu số</span>
                                            <svg className={`w-6 h-6 text-slate-400 transform transition-transform ${expandedUnitId === unit.id ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                                            </svg>
                                        </div>
                                    </div>
                                    {expandedUnitId === unit.id && (
                                        <div className="px-8 pb-4 pt-2 bg-slate-100 dark:bg-gray-800/50 border-t-2 border-slate-200 dark:border-gray-500">
                                            <h4 className="text-sm font-bold text-slate-700 dark:text-gray-300 mb-3 px-2 uppercase tracking-wide">Danh sách thành viên:</h4>
                                             {(() => {
                                                const unitTeachers = allTeachers
                                                    .filter(t => t.departmentId === unit.id)
                                                    .sort((a,b) => b.value - a.value);
                                                
                                                if (unitTeachers.length === 0) return <p className="text-sm text-slate-500 italic px-2">Chưa có thông tin giáo viên.</p>;
                                                
                                                return (
                                                    <div className="flex flex-col gap-2">
                                                        {unitTeachers.map((teacher, idx) => (
                                                            <div key={idx} className={`text-base flex justify-between items-center p-3 rounded-xl border ${teacher.value === 0 ? 'text-slate-400 bg-white border-slate-200 dark:bg-gray-800 dark:border-gray-700' : 'text-slate-700 bg-white border-slate-300 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-600 shadow-sm'}`}>
                                                                <span className="font-bold text-base">{teacher.name}</span>
                                                                <span className={`font-extrabold text-base ${teacher.value === 0 ? 'text-red-500 dark:text-red-400' : 'text-indigo-700 dark:text-indigo-400'}`}>
                                                                    {teacher.value} học liệu số
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                );
                                             })()}
                                        </div>
                                    )}
                                </li>
                            ))
                        ) : (
                             <div className="p-8 text-center text-slate-500 dark:text-gray-400 text-base">Không tìm thấy tổ chuyên môn nào khớp với tìm kiếm.</div>
                        )}
                    </ul>
                </div>
            </main>
        </div>
    );

    const renderResourceTypesDetail = () => {
        const maxTypeCount = Math.max(...RESOURCE_TYPES_DETAIL.map(t => t.count));

        return (
            <div className="flex-1 flex flex-col bg-slate-50 dark:bg-gray-800 text-slate-800 dark:text-gray-200">
                <main className="animate-fade-in">
                    <div className="flex items-center mb-6">
                        <button onClick={() => setMainView('dashboard')} className="mr-4 p-2.5 rounded-full bg-white hover:bg-slate-100 border border-slate-300 shadow-sm dark:bg-gray-700 dark:hover:bg-gray-600 transition-colors text-slate-600 dark:text-gray-300">
                            <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                            </svg>
                        </button>
                        <h2 className="text-2xl font-bold text-slate-800 dark:text-white">Chi tiết loại học liệu</h2>
                    </div>

                    <div className="bg-white dark:bg-gray-700 p-6 rounded-2xl shadow-lg border border-slate-300 dark:border-gray-500 mb-8">
                        <h3 className="text-xl font-bold text-slate-800 dark:text-white mb-6">Biểu đồ phân bố</h3>
                        <div className="space-y-6">
                            {RESOURCE_TYPES_DETAIL.map((type) => (
                                <div key={type.name} className="flex items-center group">
                                    <div 
                                        className="w-12 h-12 rounded-2xl flex items-center justify-center mr-4 flex-shrink-0 transition-transform group-hover:scale-110 shadow-md"
                                        style={{ backgroundColor: `${type.color}15` }}
                                    >
                                        <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke={type.color}>
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={type.iconPath} />
                                        </svg>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between mb-2">
                                            <span className="font-bold text-lg text-slate-700 dark:text-gray-200">{type.name}</span>
                                            <span className="font-extrabold text-lg text-slate-800 dark:text-white">{type.count.toLocaleString()}</span>
                                        </div>
                                        <div className="w-full bg-slate-100 dark:bg-gray-600 rounded-full h-4 overflow-hidden border border-slate-200 dark:border-gray-500">
                                            <div 
                                                className="h-full rounded-full transition-all duration-1000 relative shadow-inner" 
                                                style={{ width: `${(type.count / maxTypeCount) * 100}%`, backgroundColor: type.color }}
                                            >
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </main>
            </div>
        );
    };

    return (
        <>
            {mainView === 'dashboard' && renderDashboard()}
            {mainView === 'teachers_detail' && renderTeachersDetail()}
            {mainView === 'units_detail' && renderUnitsDetail()}
            {mainView === 'resource_types_detail' && renderResourceTypesDetail()}
            {mainView === 'approved_school_detail' && renderApprovedDetail('school')}
            {mainView === 'approved_department_detail' && renderApprovedDetail('department')}
        </>
    );
};
