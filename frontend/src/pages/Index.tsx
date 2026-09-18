import { useState, useCallback } from 'react';
import { useSplittoes } from '@/hooks/useSplittoes';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';
import { AppSidebar } from '@/components/splittoes/AppSidebar';
import { TopNav } from '@/components/splittoes/TopNav';
import { GroupsPage } from '@/components/splittoes/GroupsPage';
import { MembersPage } from '@/components/splittoes/MembersPage';
import { PageTransition } from '@/components/splittoes/PageTransition';
import { BillsPage } from '@/components/splittoes/BillsPage';
import { SettlementPage } from '@/components/splittoes/SettlementPage';
import type { PageId } from '@/types/splittoes';

const groupTabs: Array<{ id: PageId; label: string }> = [
  { id: 'members', label: 'Members' },
  { id: 'bills', label: 'Bills' },
  { id: 'settlement', label: 'Settle Up' },
];

const Index = () => {
  const [currentPage, setCurrentPage] = useState<PageId>('groups');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const {
    state,
    activeGroup,
    groups,
    members,
    bills,
    addGroup,
    updateGroup,
    deleteGroup,
    selectGroup,
    addMember,
    updateMember,
    deleteMember,
    addBill,
    updateBill,
    deleteBill,
    calculateSettlement
  } = useSplittoes();

  const pageOrder: PageId[] = ['groups', 'members', 'bills', 'settlement'];

  // Auto-navigate: when a group is opened, go to members
  const handleOpenGroup = (id: string) => {
    selectGroup(id);
    setCurrentPage('bills');
  };

  const navigateTab = useCallback((direction: 'left' | 'right') => {
    const idx = pageOrder.indexOf(currentPage);
    const nextIdx = direction === 'left' ? idx + 1 : idx - 1;
    if (nextIdx >= 0 && nextIdx < pageOrder.length) {
      setCurrentPage(pageOrder[nextIdx]);
    }
  }, [currentPage]);

  const swipeHandlers = useSwipeGesture({
    onSwipeLeft: () => navigateTab('left'),
    onSwipeRight: () => navigateTab('right'),
  });

  const isTabEnabled = (id: PageId): boolean => {
    if (id === 'groups') return true;
    if (id === 'members') return !!activeGroup;
    if (id === 'bills') return !!activeGroup && members.length >= 2;
    if (id === 'settlement') return !!activeGroup && bills.length > 0;
    return false;
  };

  const showGroupActions = !!activeGroup && currentPage !== 'groups';

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(129,140,248,0.17),_transparent_30%),radial-gradient(circle_at_bottom_right,_rgba(16,185,129,0.15),_transparent_35%),#f8fafc] text-slate-900 flex relative overflow-hidden font-sans">
      <AppSidebar
        currentPage={currentPage}
        onPageChange={setCurrentPage}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((prev) => !prev)}
        isTabEnabled={(id) => id === 'groups'}
        activeGroupName={activeGroup?.name}
      />

      <div className="flex-1 flex flex-col">
        <TopNav
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          hasGroup={!!activeGroup}
          isTabEnabled={isTabEnabled}
        />

        <main
          className="relative flex-1 w-full mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 2rem)' }}
          {...swipeHandlers}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -left-8 top-0 h-40 w-40 rounded-full bg-indigo-200/40 blur-3xl" />
            <div className="absolute bottom-0 right-0 h-48 w-48 rounded-full bg-emerald-200/40 blur-3xl" />
          </div>
          {showGroupActions && (
            <section className="relative mb-6 flex flex-wrap items-center justify-end gap-2 rounded-[1.5rem] border border-slate-200/80 bg-white/80 p-4 shadow-[0_12px_40px_-20px_rgba(15,23,42,0.3)] backdrop-blur-sm">
              <div className="flex flex-wrap items-center gap-2">
                {groupTabs.map((tab) => {
                  const isActive = currentPage === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCurrentPage(tab.id)}
                      className={`rounded-full border px-3 py-1.5 text-sm font-semibold transition-all ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

        <PageTransition pageKey={currentPage}>
          {currentPage === 'groups' && (
            <GroupsPage
              groups={groups}
              activeGroupId={state.activeGroupId}
              onAdd={addGroup}
              onUpdate={updateGroup}
              onDelete={deleteGroup}
              onSelect={selectGroup}
              onOpen={handleOpenGroup}
            />
          )}

          {currentPage === 'members' && (
            <MembersPage
              activeGroup={activeGroup}
              members={members}
              onAdd={addMember}
              onUpdate={updateMember}
              onDelete={deleteMember}
            />
          )}

          {currentPage === 'bills' && (
            <BillsPage
              activeGroup={activeGroup}
              members={members}
              bills={bills}
              onAdd={addBill}
              onUpdate={updateBill}
              onDelete={deleteBill}
            />
          )}

          {currentPage === 'settlement' && (
            <SettlementPage
              activeGroup={activeGroup}
              calculateSettlement={calculateSettlement}
            />
          )}
        </PageTransition>
      </main>
    </div>
  </div>
  );
};

export default Index;
