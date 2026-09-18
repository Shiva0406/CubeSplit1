import type { PageId } from '@/types/splittoes';

interface TopNavProps {
  currentPage: PageId;
  onPageChange: (page: PageId) => void;
  hasGroup?: boolean;
  isTabEnabled: (id: PageId) => boolean;
}

export const TopNav = (_props: TopNavProps) => null;
