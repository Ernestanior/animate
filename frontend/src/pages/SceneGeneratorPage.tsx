import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

interface Scene {
  sceneNumber: number;
  description: string; // 综合描述
  narrationText: string;
  hasMainCharacter: boolean; // 是否包含主角
  mainCharacterForm?: string; // 主角形态（如果有形态变化）
  supportingCharacters?: string[]; // 配角列表
}

interface SceneResult {
  mainCharacter: string; // 主角描述
  characterTransformations?: Record<string, string>; // 形态变化映射
  supportingCharacters?: Record<string, string>; // 配角描述映射
  styleDescription: string;
  scenes: Scene[];
}

export const SceneGeneratorPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [storyContent, setStoryContent] = useState('');
  const [jsonInput, setJsonInput] = useState(''); // 新增：JSON导入
  const [language, setLanguage] = useState('中文'); // 新增：语言选择
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SceneResult | null>(null);
  const [error, setError] = useState('');

  // 从上一页接收故事内容
  useEffect(() => {
    if (location.state?.storyContent) {
      setStoryContent(location.state.storyContent);
    }
  }, [location.state]);

  const handleGenerate = async () => {
    if (!storyContent.trim()) {
      setError('请输入故事内容');
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('http://localhost:8787/api/simple/tasks/temp/scenes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storyContent, language }),
      });

      if (!response.ok) {
        throw new Error('生成失败');
      }

      const data = await response.json();
      setResult({
        mainCharacter: data.mainCharacter,
        characterTransformations: data.characterTransformations,
        supportingCharacters: data.supportingCharacters,
        styleDescription: data.styleDescription,
        scenes: data.scenes,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyJSON = () => {
    if (result) {
      navigator.clipboard.writeText(JSON.stringify(result, null, 2));
      alert('已复制JSON到剪贴板');
    }
  };

  const handleGoToImage = () => {
    if (result) {
      // 传递分镜数据到图片生成页面
      navigate('/image', { 
        state: { 
          scenes: result.scenes,
          mainCharacter: result.mainCharacter,
          characterTransformations: result.characterTransformations,
          supportingCharacters: result.supportingCharacters,
          styleDescription: result.styleDescription,
        } 
      });
    }
  };

  const handleImportJSON = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      
      // 验证JSON格式
      if (!parsed.mainCharacter || !parsed.styleDescription || !Array.isArray(parsed.scenes)) {
        throw new Error('JSON格式不正确，请确保包含 mainCharacter, styleDescription 和 scenes 字段');
      }

      // 验证scenes格式
      for (const scene of parsed.scenes) {
        if (!scene.sceneNumber || !scene.description || !scene.narrationText || scene.hasMainCharacter === undefined) {
          throw new Error('场景格式不正确，每个场景必须包含 sceneNumber, description, narrationText, hasMainCharacter');
        }
      }

      setResult(parsed);
      setError('');
      alert('JSON导入成功！');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'JSON解析失败');
    }
  };

  return (
    <>
      <Navbar />
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: 20 }}>
        <h1>分镜生成器</h1>
        
        {/* 方式1：从故事生成分镜 */}
        <div style={{ marginBottom: 30, padding: 20, border: '2px solid #007bff', borderRadius: 8 }}>
          <h2 style={{ marginTop: 0 }}>方式1：从故事生成分镜</h2>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 5 }}>故事内容</label>
            <textarea
              value={storyContent}
              onChange={(e) => setStoryContent(e.target.value)}
              placeholder="粘贴你的故事内容..."
              rows={8}
              style={{ width: '100%', padding: 8, fontSize: 16, fontFamily: 'inherit' }}
            />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 5 }}>输出语言</label>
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
            {loading ? '生成中（约30秒）...' : '生成分镜'}
          </button>
        </div>

        {/* 方式2：导入JSON */}
        <div style={{ marginBottom: 30, padding: 20, border: '2px solid #28a745', borderRadius: 8 }}>
          <h2 style={{ marginTop: 0 }}>方式2：导入外部JSON</h2>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', marginBottom: 5 }}>JSON内容</label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder='粘贴JSON格式的分镜数据，例如：
{
  "mainCharacter": "主角名字",
  "characterTransformations": {
    "毛毛虫": "青色皮肤小虫，10条腿，花瓣形花纹",
    "蝴蝶": "五彩斑斓翅膀，金色光芒"
  },
  "supportingCharacters": {"配角名": "配角描述"},
  "styleDescription": "风格描述",
  "scenes": [
    {
      "sceneNumber": 1,
      "description": "综合场景描述",
      "hasMainCharacter": true,
      "mainCharacterForm": "毛毛虫",
      "supportingCharacters": [],
      "narrationText": "旁白文本"
    }
  ]
}'
              rows={12}
              style={{ width: '100%', padding: 8, fontSize: 14, fontFamily: 'monospace' }}
            />
          </div>

          <button
            onClick={handleImportJSON}
            style={{
              padding: '10px 20px',
              fontSize: 16,
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: 4,
              cursor: 'pointer',
            }}
          >
            导入JSON并生成图片
          </button>
        </div>

        {error && (
          <div style={{ marginTop: 20, padding: 10, backgroundColor: '#ffebee', color: '#c62828', borderRadius: 4 }}>
            {error}
          </div>
        )}

        {result && (
          <div style={{ marginTop: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2>生成结果（{result.scenes.length} 个场景）</h2>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={handleCopyJSON}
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
                  复制JSON
                </button>
                <button
                  onClick={handleGoToImage}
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
                  生成图片 →
                </button>
              </div>
            </div>

            <div style={{ marginBottom: 20, padding: 15, backgroundColor: '#f5f5f5', borderRadius: 4 }}>
              <h3>主角描述</h3>
              <p>{result.mainCharacter}</p>
              {result.characterTransformations && Object.keys(result.characterTransformations).length > 0 && (
                <>
                  <h3>角色形态变化</h3>
                  {Object.entries(result.characterTransformations).map(([form, desc]) => (
                    <p key={form}><strong>{form}:</strong> {desc}</p>
                  ))}
                </>
              )}
              {result.supportingCharacters && Object.keys(result.supportingCharacters).length > 0 && (
                <>
                  <h3>配角描述</h3>
                  {Object.entries(result.supportingCharacters).map(([name, desc]) => (
                    <p key={name}><strong>{name}:</strong> {desc}</p>
                  ))}
                </>
              )}
              <h3>风格描述</h3>
              <p>{result.styleDescription}</p>
            </div>

            <div>
              {result.scenes.map((scene) => (
                <div
                  key={scene.sceneNumber}
                  style={{
                    marginBottom: 15,
                    padding: 15,
                    border: '1px solid #ddd',
                    borderRadius: 4,
                    backgroundColor: 'white',
                  }}
                >
                  <h3>场景 {scene.sceneNumber}</h3>
                  <p><strong>场景描述：</strong>{scene.description}</p>
                  <p><strong>包含主角：</strong>{scene.hasMainCharacter ? '是' : '否'}</p>
                  {scene.mainCharacterForm && (
                    <p><strong>主角形态：</strong>{scene.mainCharacterForm}</p>
                  )}
                  {scene.supportingCharacters && scene.supportingCharacters.length > 0 && (
                    <p><strong>配角：</strong>{scene.supportingCharacters.join(', ')}</p>
                  )}
                  <p><strong>旁白文本：</strong>{scene.narrationText}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
};
