import { useState, useRef, useEffect } from 'react';
import { FaUserCircle, FaSignOutAlt } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

function AdminNavbar() {
    const [showMenu, setShowMenu] = useState(false);
    const menuRef = useRef(null);
    const navigate = useNavigate();

    // Close menu on outside click
    useEffect(() => {
        const handleClick = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setShowMenu(false);
            }
        };
        if (showMenu) document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [showMenu]);

    const handleLogout = () => {
        localStorage.removeItem('adminLoggedIn');
        setShowMenu(false);
        navigate('/login');
    };

    return (
        <nav className="admin-navbar">
            <div className="navbar-left">
                <h1 className="dashboard-title">InterviewIQ</h1>
            </div>
            <div className="navbar-right" style={{ position: 'relative' }}>
                <FaUserCircle size={32} className="profile-icon" title="Profile" style={{ cursor: 'pointer' }} onClick={() => setShowMenu((v) => !v)} />
                {showMenu && (
                    <div ref={menuRef} style={{ position: 'absolute', top: 48, right: 0, background: '#fff', borderRadius: 12, boxShadow: '0 4px 16px rgba(0,0,0,0.08)', minWidth: 160, zIndex: 100, border: '1px solid #f0f0f0', padding: '0.5rem 0' }}>
                        <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', background: 'none', border: 'none', padding: '12px 20px', fontSize: '1rem', color: '#222b45', cursor: 'pointer', borderRadius: 8, transition: 'background 0.15s', outline: 'none' }}
                            onMouseOver={e => e.currentTarget.style.background = '#f3f6fa'}
                            onMouseOut={e => e.currentTarget.style.background = 'none'}
                        >
                            <FaSignOutAlt style={{ fontSize: 18 }} />
                            Log out
                        </button>
                    </div>
                )}
            </div>
        </nav>
    );
}

export default AdminNavbar;