import { useLocation, useNavigate } from 'react-router-dom';
import { FaTachometerAlt, FaUserFriends, FaQuestionCircle, FaChartBar, FaCog } from 'react-icons/fa';
import '../css/admin.css';
import bostonLogo from '../../src/assets/boston.png';

const navLinks = [
  { label: 'Dashboard', path: '/admin', icon: <FaTachometerAlt /> },
  { label: 'Interviews', path: '/ongoing-interviews', icon: <FaUserFriends /> },
  { label: 'Questions', path: '/AddMasterQuestion', icon: <FaQuestionCircle /> },
  { label: 'Analytics', path: '/analytics', icon: <FaChartBar /> },
  { label: 'Settings', path: '/admin?showConfig=1', icon: <FaCog /> },
];

function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <aside className="admin-sidebar">
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '18px 0 24px 0' }}>
        <img src={bostonLogo} alt="Boston Scientific Logo" style={{ maxWidth: 120, maxHeight: 48, objectFit: 'contain' }} />
      </div>
      <div className="sidebar-nav">
        {navLinks.map(link => (
          <button
            key={link.path}
            className={`sidebar-link${location.pathname === link.path ? ' active' : ''}`}
            onClick={() => navigate(link.path)}
          >
            <span className="sidebar-icon">{link.icon}</span>
            <span className="sidebar-label">{link.label}</span>
          </button>
        ))}
      </div>
    </aside>
  );
}

export default Sidebar; 