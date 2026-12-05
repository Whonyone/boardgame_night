import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource/pinyon-script/400.css'
import '@fontsource/diphylleia/400.css'      // 산하엽: 제목·큰 문구
import '@fontsource/gowun-batang/400.css'    // 고운바탕: 본문
import '@fontsource/gowun-batang/700.css'
import './scrollcraft.css'
import './App.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
