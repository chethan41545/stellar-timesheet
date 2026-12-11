import React from 'react';
import { Box, Typography } from '@mui/material';
import { Outlet, useLocation } from 'react-router-dom';
import Header from '../shared/Header/Header';
import Sidebar from '../shared/SideBar/Sidebar';


const routeTitles: Record<string, string> = {
  '/users-timesheet': 'Users Timesheet',
};


const CommonLayout: React.FC = () => {

  const location = useLocation();
  const title = routeTitles[location.pathname] || null;

  const handleLogout = () => {
    console.log('Logging out...');
  };

  const isTimesheetsPage = location.pathname === "/timesheets";


  return (
    // height rather than minHeight, so the shell is exactly the viewport and
    // the page-content Box below is what actually scrolls. With minHeight the
    // shell grew with its content and the window scrolled instead, which left
    // that Box's overflow:'auto' as a scroll container that never scrolled.
    // Anything using position:sticky inside it then had nothing to stick to.
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      {/* Header - Fixed at top */}
      <Box position={"sticky"} top={0} zIndex={1000}>
        <Header
          userName={localStorage.getItem('user_full_name')}
          onLogout={handleLogout}
          userRole={localStorage.getItem('role')}
        />
      </Box>

      {/* Main content area with sidebar and page content */}
      {/* minHeight: 0 rather than overflow: hidden. The row still cannot grow
          past the viewport, since height: 100vh above plus flex: 1 here bounds
          it, and the page-content Box below is still the scroll container, so
          sticky headers inside it behave exactly as before. But hidden also
          clipped the sidebar's expanded panel, which overlays the page. */}
      <Box sx={{
        display: 'flex',
        flex: 1,
        minHeight: 0
      }}>
        {/* Sidebar owns its own width: 56px as a rail, 212px when pinned. */}
        <Sidebar />

        {/* Page Content */}
        {/* Page Content */}
        {isTimesheetsPage ? (
          // 🔹 Timesheets: ONLY outlet
          <Box sx={{ flex: 1, minWidth: 0, overflow: 'auto' }}>
            <Outlet />
          </Box>
        ) : (
          // 🔹 Other pages: full layout
          <Box
            sx={(theme) => ({
              flex: 1,
              p: 3,
              minWidth: 0,
              overflow: 'auto',
              backgroundColor: theme.customColors.surfaceDark,
            })}
          >
            {
              title && (
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 600,
                    color: 'text.main',
                    mb: 3,
                  }}
                >
                  {title}
                </Typography>

              )
            }


            <Outlet />
          </Box>
        )}


      </Box>
    </Box>
  );
};

export default CommonLayout;