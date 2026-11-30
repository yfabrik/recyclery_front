import {
  AccountCircle,
  AdminPanelSettings,
  Build,
  Dashboard,
  DeleteSweep,
  DesktopWindows,
  ExitToApp,
  GridView,
  Inventory,
  Menu as MenuIcon,
  Notifications,
  PointOfSale,
  QrCode,
  Settings,
  Store,
  TouchApp,
  ViewAgenda,
} from '@mui/icons-material';
import {
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState, type ElementType, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useAuth, type PermissionAction, type PermissionModule } from '../contexts/AuthContext';
import { NEXT_OPTION_LOOK, OPTION_LOOK_NAMES, type OptionLook } from '../constants/optionLooks';
import { useTouchLayout } from '../contexts/TouchLayoutContext';
import { getUserRoleLabel } from '../constants/userRoles';

interface NavBarProps {
  onMenuToggle: () => void
}
type NavItem = {
  label: string;
  path: string;
  icon: ElementType;
  permission: `${PermissionModule}.${PermissionAction}` | "";
}


const Navbar = ({ onMenuToggle }: NavBarProps) => {


  const { isAuthenticated, hasModuleAccess } = useAuth();
  const { isTouchLayout } = useTouchLayout();




  const mainMenuItems = [
    { label: 'Tableau de bord', path: '/dashboard', icon: Dashboard, permission: 'dashboard.read' },
    { label: 'Arrivages', path: '/arrivals', icon: Inventory, permission: 'arrival.read' },
    { label: 'Étiquetage', path: '/labels', icon: QrCode, permission: 'label.read' },
    { label: 'Logiciel de caisse', path: '/pos', icon: PointOfSale, permission: 'caisse.read' },
    { label: 'Gestion des déchets', path: '/waste-management', icon: DeleteSweep, permission: 'waste.read' },
    { label: 'Outils Salariés', path: '/employee-tools', icon: Build, permission: "" },
    { label: 'Administration', path: '/admin', icon: AdminPanelSettings, permission: "administration.read" },
  ] as const satisfies readonly NavItem[];

  // const otherMenuItems = [
  //   { label: 'Ventes', path: '/sales', icon: PointOfSale, permission: 'reports.sales' },
  //   { label: 'Recycleries', path: '/recycleries', icon: Store, permission: 'admin.stores' },
  //   { label: 'Paramètres', path: '/settings', icon: Settings, permission: 'admin.users' },
  // ] as const satisfies readonly NavItem[];

  const filteredMainMenuItems = mainMenuItems.filter(item => {
    if (!item.permission) return true;
    const [module, action] = item.permission.split('.') as [
      PermissionModule,
      PermissionAction,
    ];
    return hasModuleAccess(module, action);
  });


  if (!isAuthenticated) {
    return null;
  }
  //TODO ADD DRAWER FOR RESPONSIVE 
  return (
    <AppBar
      position="fixed"
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        // background: 'linear-gradient(135deg, #1976d2 0%, #1565c0 50%, #0d47a1 100%)',
        boxShadow: '0 4px 20px rgba(25, 118, 210, 0.3)',
      }}
    >
      <Toolbar>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="menu"
          onClick={onMenuToggle}
          sx={{ mr: 2 }}
        >
          <MenuIcon />
        </IconButton>

        <Typography
          variant="h6"
          component="div"
          sx={{
            flexGrow: 1,
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            gap: 1
          }}
        >
          <Store />
          Recyclerie Management
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {/* Navigation rapide */}
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: isTouchLayout ? 0.5 : 1 }}>
            {/* Éléments principaux */}
            {filteredMainMenuItems.map((item) => (
              <NavbarItem key={item.path} item={item} />
            ))}
          </Box>

          {/* Mode tactile. Le look des cartes est avant : le bouton du mode ne bouge pas quand il apparaît. */}
          <OptionLookToggle />
          <TouchLayoutToggle />

          {/* Notifications */}
          <Tooltip title="Notifications">
            <IconButton
              color="inherit"
              sx={{
                '&:hover': {
                  backgroundColor: 'rgba(255,255,255,0.15)',
                  transform: 'scale(1.1)',
                },
                transition: 'all 0.2s ease-in-out',
                borderRadius: '8px',
              }}
            >
              <Badge badgeContent={42} color="error">
                <Notifications />
              </Badge>
            </IconButton>
          </Tooltip>

          {/* Menu utilisateur */}
          <UserMenu />
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;

const iconButtonHoverSx = {
  '&:hover': {
    backgroundColor: 'rgba(255,255,255,0.15)',
    transform: 'scale(1.1)',
  },
  transition: 'all 0.2s ease-in-out',
  borderRadius: '8px',
} as const;

const TouchLayoutToggle = () => {
  const { isTouchLayout, toggleTouchLayout } = useTouchLayout();

  return (
    <Tooltip title={isTouchLayout ? 'Mode classique' : 'Mode tactile'}>
      <IconButton
        color="inherit"
        aria-label={isTouchLayout ? 'Activer le mode classique' : 'Activer le mode tactile'}
        aria-pressed={isTouchLayout}
        onClick={toggleTouchLayout}
        sx={{
          ...iconButtonHoverSx,
          backgroundColor: isTouchLayout ? 'rgba(255,255,255,0.15)' : 'transparent',
        }}
      >
        {isTouchLayout ? <DesktopWindows /> : <TouchApp />}
      </IconButton>
    </Tooltip>
  );
};

/** Per current look: how the button shows the look it switches to. */
const OPTION_LOOK_SWITCHES = {
  cards: { label: 'Afficher en tuiles', Icon: ViewAgenda },
  tiles: { label: 'Afficher en cartes', Icon: GridView },
} as const satisfies Record<OptionLook, { label: string; Icon: ElementType }>;

const OptionLookToggle = () => {
  const { isTouchLayout, optionLook, toggleOptionLook } = useTouchLayout();
  if (!isTouchLayout) return null;
  const { label, Icon } = OPTION_LOOK_SWITCHES[optionLook];

  return (
    <Tooltip title={OPTION_LOOK_NAMES[NEXT_OPTION_LOOK[optionLook]]}>
      <IconButton color="inherit" aria-label={label} onClick={toggleOptionLook} sx={iconButtonHoverSx}>
        <Icon />
      </IconButton>
    </Tooltip>
  );
};

const UserMenu = () => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const { logout, user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  if (!isAuthenticated) return null;
  if (!user) return null;//TODO isauthenticated should ensure user is not null
  //TODO should logout redirect to login page?
  const handleLogout = () => {
    logout();
    handleUserMenuClose();
    navigate('/login');
  };


  const handleUserMenuOpen = (event: MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  return (<>
    <Tooltip title="Profil utilisateur">
      <IconButton
        size="large"
        edge="end"
        aria-label="compte utilisateur"
        aria-controls="menu-appbar"
        aria-haspopup="true"
        onClick={handleUserMenuOpen}
        color="inherit"
        sx={{
          '&:hover': {
            backgroundColor: 'rgba(255,255,255,0.15)',
            transform: 'scale(1.05)',
          },
          transition: 'all 0.2s ease-in-out',
          borderRadius: '50%',
        }}
      >
        <Avatar sx={{
          width: 32,
          height: 32,
          bgcolor: 'rgba(255,255,255,0.2)',
          color: 'white',
          fontWeight: 'bold',
          border: '2px solid rgba(255,255,255,0.3)',
        }}>
          {user.username.charAt(0).toUpperCase()}
        </Avatar>
      </IconButton>
    </Tooltip>

    <Menu
      id="menu-appbar"
      anchorEl={anchorEl}
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'right',
      }}
      keepMounted
      transformOrigin={{
        vertical: 'top',
        horizontal: 'right',
      }}
      open={Boolean(anchorEl)}
      onClose={handleUserMenuClose}
    >
      <MenuItem disabled>
        <Box>
          <Typography variant="subtitle2">{user.username}</Typography>
          <Typography variant="caption" color="textSecondary">
            {getUserRoleLabel(user.role)}
          </Typography>
        </Box>
      </MenuItem>

      <MenuItem onClick={() => { navigate('/profile'); handleUserMenuClose(); }}>
        <AccountCircle sx={{ mr: 1 }} />
        Mon profil
      </MenuItem>

      <MenuItem onClick={() => { navigate('/settings'); handleUserMenuClose(); }}>
        <Settings sx={{ mr: 1 }} />
        Paramètres
      </MenuItem>

      <MenuItem onClick={handleLogout}>
        <ExitToApp sx={{ mr: 1 }} />
        Déconnexion
      </MenuItem>
    </Menu>
  </>

  )
}

interface NavbarItemProps {
  item: NavItem;
}
const NavbarItem = ({ item }: NavbarItemProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isTouchLayout } = useTouchLayout();
  const Icon = item.icon;
  const isActive = location.pathname === item.path;
  return (
    <Tooltip key={item.path} title={item.label}>
      <Button
        color="inherit"
        onClick={() => navigate(item.path)}
        startIcon={<Icon />}
        sx={{
          // The wide touch padding would push the buttons on the right off the kiosk screen.
          ...(isTouchLayout && { px: 1 }),
          backgroundColor: isActive ? 'rgba(255,255,255,0.15)' : 'transparent',
          borderRadius: '8px',
          fontWeight: isActive ? 'bold' : 'normal',
          '&:hover': {
            backgroundColor: 'rgba(255,255,255,0.25)',
            transform: 'translateY(-1px)',
            boxShadow: '0 2px 8px rgba(255,255,255,0.2)',
          },
          transition: 'all 0.2s ease-in-out',
        }}
      >
        {item.label}
      </Button>
    </Tooltip>)
}