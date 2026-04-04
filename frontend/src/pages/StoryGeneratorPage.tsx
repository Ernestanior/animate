import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

interface StoryResult {
  content: string;
  wordCount: number;
  coverImage?: string; // 新增：封面图URL
}

export const StoryGeneratorPage: React.FC = () => {
  const navigate = useNavigate();
  const [theme, setTheme] = useState('');
  const [targetAudience, setTargetAudience] = useState('3-6岁');
  const [wordCount, setWordCount] = useState('500-1000'); // 改为字数范围
  const [language, setLanguage] = useState('中文'); // 新增：语言选择
  const [loading, setLoading] = useState(false);
  const [generatingCover, setGeneratingCover] = useState(false); // 新增：封面图生成状态
  const [result, setResult] = useState<StoryResult | null>(null);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!theme.trim()) {
      setError('请输入故事主题');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('http://localhost:8787/api/simple/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, targetAudience, wordCount, language }),
      });

      if (!response.ok) {
        throw new Error('生成失败');
      }

      const data = await response.json();
      const storyResult = {
        content: data.story.content,
        wordCount: data.story.wordCount,
      };
      setResult(storyResult);

      // 自动生成封面图
      if (data.taskId) {
        setGeneratingCover(true);
        try {
          const coverResponse = await fetch(`http://localhost:8787/api/simple/tasks/${data.taskId}/cover`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ theme, language }),
          });

          if (coverResponse.ok) {
            const coverData = await coverResponse.json();
            setResult(prev => prev ? { ...prev, coverImage: coverData.coverImageUrl } : null);
          }
        } catch (coverError) {
          console.error('封面图生成失败:', coverError);
          // 封面图失败不影响主流程
        } finally {
          setGeneratingCover(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (result) {
      navigator.clipboard.writeText(result.content);
      alert('已复制到剪贴板');
    }
  };

  const handleGoToScene = () => {
    if (result) {
      // 通过 state 传递故事内容到分镜页面
      navigate('/scene', { state: { storyContent: result.content } });
    }
  };

  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
        <h1>故事生成器</h1>
        
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 5 }}>故事主题</label>
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder="例如：小兔子找萝卜"
            style={{ width: '100%', padding: 8, fontSize: 16 }}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 5 }}>目标年龄</label>
          <select
            value={targetAudience}
            onChange={(e) => setTargetAudience(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 16 }}
          >
            <option value="3-6岁">3-6岁</option>
            <option value="6-9岁">6-9岁</option>
            <option value="9-12岁">9-12岁</option>
          </select>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 5 }}>语言</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 16 }}
          >
            <option value="中文">中文</option>
            <option value="English">English</option>
            <option value="日本語">日本語</option>
            <option value="한국어">한국어</option>
          </select>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', marginBottom: 5 }}>字数范围</label>
          <select
            value={wordCount}
            onChange={(e) => setWordCount(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 16 }}
          >
            <option value="200">200字以内</option>
            <option value="200-500">200-500字</option>
            <option value="500-1000">500-1000字</option>
            <option value="1000-1500">1000-1500字</option>
            <option value="1500-2000">1500-2000字</option>
          </select>
        </div>

        <button
          onClick={handleGenerate}
          disabled={loading}
          style={{
            padding: '10px 20px',
            fontSize: 16,
            backgroundColor: loading ? '#ccc' : '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: 4,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '生成中（约20秒）...' : '生成故事'}
        </button>

        {error && (
          <div style={{ marginTop: 20, padding: 10, backgroundColor: '#ffebee', color: '#c62828', borderRadius: 4 }}>
            {error}
          </div>
        )}

        {result && (
          <div style={{ marginTop: 20 }}>
            {/* 封面图 */}
            {(result.coverImage || generatingCover) && (
              <div style={{ marginBottom: 20 }}>
                <h3>故事封面</h3>
                {generatingCover ? (
                  <div style={{ 
                    width: '100%', 
                    height: 300, 
                    backgroundColor: '#f0f0f0', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center',
                    borderRadius: 8,
                  }}>
                    <div>
                      <div style={{ fontSize: 18, marginBottom: 10 }}>🎨 正在生成封面图...</div>
                      <div style={{ fontSize: 14, color: '#666' }}>预计需要60秒</div>
                    </div>
                  </div>
                ) : result.coverImage ? (
                  <img 
                    src={result.coverImage} 
                    alt="故事封面" 
                    style={{ 
                      width: '100%', 
                      maxHeight: 400, 
                      objectFit: 'contain',
                      borderRadius: 8,
                      border: '1px solid #ddd',
                    }} 
                  />
                ) : null}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2>生成结果（{result.wordCount} 字）</h2>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={handleCopy}
                  style={{
                    padding: '5px 15px',
                    fontSize: 14,
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  复制
                </button>
                <button
                  onClick={handleGoToScene}
                  style={{
                    padding: '5px 15px',
                    fontSize: 14,
                    backgroundColor: '#007bff',
                    color: 'white',
                    border: 'none',
                    borderRadius: 4,
                    cursor: 'pointer',
                  }}
                >
                  生成分镜 →
                </button>
              </div>
            </div>
            <div
              style={{
                padding: 15,
                backgroundColor: '#f5f5f5',
                borderRadius: 4,
                whiteSpace: 'pre-wrap',
                lineHeight: 1.8,
              }}
            >
              {result.content}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
