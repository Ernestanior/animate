import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export const Navbar: React.FC = () => {
  const location = useLocation();

  const navStyle = {
    backgroundColor: '#2c3e50',
    padding: '15px 30px',
    display: 'flex',
    gap: '20px',
    alignItems: 'center',
  };

  const linkStyle = (path: string) => ({
    color: location.pathname === path ? '#3498db' : 'white',
    textDecoration: 'none',
    fontSize: 16,
    fontWeight: location.pathname === path ? 'bold' : 'normal',
  });

  return (
    <nav style={navStyle}>
      <Link to="/" style={linkStyle('/')}>首页</Link>
      <Link to="/story" style={linkStyle('/story')}>故事生成</Link>
      <Link to="/scene" style={linkStyle('/scene')}>分镜生成</Link>
      <Link to="/image" style={linkStyle('/image')}>图片生成</Link>
    </nav>
  );
};
