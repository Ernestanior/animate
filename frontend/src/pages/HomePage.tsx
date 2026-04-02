import React from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export const HomePage: React.FC = () => {
  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '50px auto', padding: 20, textAlign: 'center' }}>
        <h1 style={{ fontSize: 48, marginBottom: 20 }}>儿童故事生成工具</h1>
        <p style={{ fontSize: 18, color: '#666', marginBottom: 50 }}>
          三个独立的AI工具，简单易用
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 20 }}>
          <Link
            to="/story"
            style={{
              padding: 30,
              backgroundColor: '#007bff',
              color: 'white',
              textDecoration: 'none',
              borderRadius: 8,
              transition: 'transform 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <h2 style={{ fontSize: 24, marginBottom: 10 }}>📝 故事生成</h2>
            <p>输入主题，AI生成完整故事</p>
          </Link>

          <Link
            to="/scene"
            style={{
              padding: 30,
              backgroundColor: '#28a745',
              color: 'white',
              textDecoration: 'none',
              borderRadius: 8,
              transition: 'transform 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <h2 style={{ fontSize: 24, marginBottom: 10 }}>🎬 分镜生成</h2>
            <p>输入故事，AI生成分镜脚本</p>
          </Link>

          <Link
            to="/image"
            style={{
              padding: 30,
              backgroundColor: '#dc3545',
              color: 'white',
              textDecoration: 'none',
              borderRadius: 8,
              transition: 'transform 0.2s',
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
            onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
          >
            <h2 style={{ fontSize: 24, marginBottom: 10 }}>🎨 图片生成</h2>
            <p>输入描述，AI生成图片</p>
          </Link>
        </div>
      </div>
    </>
  );
};
