import { BrowserRouter, Navigate, Route, Routes, Link, useNavigate } from 'react-router-dom'
import { createContext, useContext, useEffect, useState } from 'react'
import {
  Archive, Bell, ChevronDown, Download, FileText, FolderOpen, Grid2X2,
  HardDrive, LayoutDashboard, LogOut, Menu, Search, Settings, Share2,
  ShieldCheck, Trash2, Upload, User, Users, X
} from 'lucide-react'
import api from './services/api'
import './index.css'

const AuthContext = createContext(null)

function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('echoshare_user')
    return saved ? JSON.parse(saved) : null
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('echoshare_token')
    if (!token) { setLoading(false); return }
    api.get('/auth/me')
      .then(({ data }) => { setUser(data); localStorage.setItem('echoshare_user', JSON.stringify(data)) })
      .catch(() => { localStorage.removeItem('echoshare_token'); localStorage.removeItem('echoshare_user'); setUser(null) })
      .finally(() => setLoading(false))
  }, [])

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    localStorage.setItem('echoshare_token', data.token)
    localStorage.setItem('echoshare_user', JSON.stringify(data.user))
    setUser(data.user)
  }
  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload)
    localStorage.setItem('echoshare_token', data.token)
    localStorage.setItem('echoshare_user', JSON.stringify(data.user))
    setUser(data.user)
  }
  const logout = async () => {
    try { await api.post('/auth/logout') } catch {}
    localStorage.removeItem('echoshare_token')
    localStorage.removeItem('echoshare_user')
    setUser(null)
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout, setUser }}>{children}</AuthContext.Provider>
}

const useAuth = () => useContext(AuthContext)

function ProtectedRoute({ children, admin = false }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="loading"><span /></div>
  if (!user) return <Navigate to="/login" replace />
  if (admin && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return children
}

function Navbar() {
  const { user, logout } = useAuth()
  return (
    <header className="topbar">
      <Link className="brand" to={user ? '/dashboard' : '/'}><span className="brand-mark"><Share2 size={21} /></span>EchoShare</Link>
      {user ? (
        <div className="top-actions">
          <Link className="icon-button" to="/notifications" aria-label="Notifications"><Bell size={19} /></Link>
          <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <button className="logout-button" onClick={logout}><LogOut size={17} /> Logout</button>
        </div>
      ) : (
        <nav className="landing-nav">
          <a href="#features">Features</a><a href="#how">How it works</a>
          <Link className="button ghost" to="/login">Log in</Link>
          <Link className="button primary" to="/register">Get started</Link>
        </nav>
      )}
    </header>
  )
}

function Landing() {
  return (
    <>
      <Navbar />
      <main>
        <section className="hero-section">
          <div className="hero-copy">
            <div className="eyebrow">SMART FILE COLLABORATION</div>
            <h1>Share knowledge.<br /><span>Move faster.</span></h1>
            <p>EchoShare keeps every file, permission and conversation securely connected in one simple workspace.</p>
            <div className="hero-actions"><Link className="button primary large" to="/register">Start sharing free</Link><a className="button ghost large" href="#how">See how it works</a></div>
            <div className="trust-row"><span><ShieldCheck size={16} /> Secure by default</span><span><Users size={16} /> Built for teams</span></div>
          </div>
          <div className="hero-visual">
            <div className="visual-card">
              <div className="visual-header"><div><span className="dot red" /><span className="dot amber" /><span className="dot green" /></div><Search size={15} /></div>
              <div className="visual-row"><div className="file-icon pdf">PDF</div><div><strong>Quarterly report.pdf</strong><small>Shared with 8 people</small></div><span className="status">Ready</span></div>
              <div className="visual-row"><div className="file-icon doc">DOC</div><div><strong>Project brief.docx</strong><small>Edited 12 minutes ago</small></div><span className="status">Synced</span></div>
              <div className="floating-share"><Share2 size={17} /><div><strong>Secure link created</strong><small>Expires in 7 days</small></div></div>
            </div>
          </div>
        </section>
        <section className="feature-section" id="features">
          <div className="section-heading"><div className="eyebrow">EVERYTHING IN ONE PLACE</div><h2>Files that work the way you do</h2></div>
          <div className="feature-grid">
            {[['Secure sharing', 'Control who can view or edit every file.'], ['Fast search', 'Find files and shared knowledge in seconds.'], ['Smart dashboard', 'See uploads, shares and storage at a glance.']].map(([title, text], i) => (
              <article className="feature-card" key={title}><div className="feature-icon">{i === 0 ? <Share2 /> : i === 1 ? <Search /> : <Grid2X2 />}</div><h3>{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </section>
        <section className="how-section" id="how"><div className="section-heading"><div className="eyebrow">HOW IT WORKS</div><h2>Three steps to better sharing</h2></div><div className="steps">{['Upload your files','Choose who gets access','Share and collaborate'].map((s,i)=><div className="step" key={s}><span>{i+1}</span><strong>{s}</strong></div>)}</div></section>
      </main>
      <footer><Link className="brand" to="/"><span className="brand-mark"><Share2 size={21} /></span>EchoShare</Link><span>© 2026 EchoShare</span></footer>
    </>
  )
}

function AuthPage({ mode }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const isRegister = mode === 'register'
  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true)
    if (isRegister) {
      if (form.name.trim().length < 2) {
        setError('Please enter your full name')
        setBusy(false)
        return
      }
      if (form.password.length < 8) {
        setError('Password must be at least 8 characters')
        setBusy(false)
        return
      }
      if (form.password !== form.confirmPassword) {
        setError('Passwords do not match')
        setBusy(false)
        return
      }
    }
    try { isRegister ? await register(form) : await login(form); navigate('/dashboard') }
    catch (err) {
      if (err.code === 'ERR_NETWORK') setError('Cannot reach the EchoShare server. Make sure the backend is running.')
      else setError(err.response?.data?.message || 'Could not complete the request')
    }
    finally { setBusy(false) }
  }
  return (
    <div className="auth-page">
      <Link className="brand auth-brand" to="/"><span className="brand-mark"><Share2 size={21} /></span>EchoShare</Link>
      <form className="auth-card" onSubmit={submit}>
        <div className="eyebrow">{isRegister ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</div>
        <h2>{isRegister ? 'Start sharing smarter' : 'Log in to EchoShare'}</h2>
        {isRegister && <label>Full name<input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Alex Morgan" required /></label>}
        <label>Email address<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} placeholder="you@example.com" required /></label>
        <label>Password<input type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} placeholder="At least 8 characters" required /></label>
        {isRegister && <label>Confirm password<input type="password" value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})} required /></label>}
        {error && <div className="form-error">{error}</div>}
        <button className="button primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}</button>
        <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to EchoShare?' } <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create account'}</Link></p>
      </form>
    </div>
  )
}

function AppLayout({ children }) {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()
  return (
    <div className="app-shell">
      <aside className={open ? 'sidebar open' : 'sidebar'}>
        <Link className="brand" to="/dashboard"><span className="brand-mark"><Share2 size={20} /></span>EchoShare</Link>
        <nav>
          <Link to="/dashboard"><LayoutDashboard />Dashboard</Link>
          <Link to="/files"><FolderOpen />My files</Link>
          <Link to="/shared"><Share2 />Shared</Link>
          <Link to="/notifications"><Bell />Notifications</Link>
          <Link to="/profile"><User />Profile</Link>
          {user?.role === 'admin' && <Link to="/admin"><ShieldCheck />Admin</Link>}
        </nav>
        <button className="sidebar-close" onClick={()=>setOpen(false)}><X /></button>
      </aside>
      <div className="app-main">
        <Navbar />
        <button className="mobile-menu" onClick={()=>setOpen(true)}><Menu /></button>
        <main className="dashboard-main">{children}</main>
      </div>
    </div>
  )
}

function Dashboard() {
  const { user } = useAuth()
  const [files, setFiles] = useState([])
  const [sent, setSent] = useState([])
  const [received, setReceived] = useState([])
  useEffect(() => {
    Promise.all([api.get('/files'), api.get('/shares/sent'), api.get('/shares/received')])
      .then(([f,s,r])=>{setFiles(f.data);setSent(s.data);setReceived(r.data)})
      .catch(()=>{})
  }, [])
  const storage = files.reduce((sum,f)=>sum+(f.fileSize||0),0)
  return (
    <AppLayout>
      <div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Welcome back, {user?.name?.split(' ')[0]}</h1></div><Link className="button primary" to="/files"><Upload size={17}/>Upload file</Link></div>
      <div className="stats-grid">
        {[['Uploaded files',files.length,FolderOpen],['Shared files',sent.length,Share2],['Received files',received.length,Archive],['Storage used',formatBytes(storage),HardDrive]].map(([label,value,Icon])=><article className="stat-card" key={label}><div><span>{label}</span><strong>{value}</strong></div><div className="stat-icon"><Icon/></div></article>)}
      </div>
      <div className="dashboard-grid">
        <section className="panel"><div className="panel-heading"><h2>Recent files</h2><Link to="/files">View all</Link></div><FileTable files={files.slice(0,5)} compact /></section>
        <section className="panel storage-panel"><h2>Storage</h2><div className="storage-ring" style={{'--percent':`${Math.min(100,storage/50/1024/1024)}%`}}><div><strong>{formatBytes(storage)}</strong><span>of 50 MB</span></div></div></section>
      </div>
    </AppLayout>
  )
}

function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units=['B','KB','MB','GB']; const i=Math.min(units.length-1,Math.floor(Math.log(bytes)/Math.log(1024)))
  return `${(bytes/Math.pow(1024,i)).toFixed(i ? 1 : 0)} ${units[i]}`
}

function FileTable({ files, compact=false, onDelete, onRename }) {
  const download = async (id) => {
    const response = await api.get(`/files/${id}/download`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = url
    link.download = 'download'
    link.click()
    window.URL.revokeObjectURL(url)
  }
  if (!files.length) return <div className="empty-state"><FolderOpen/><h3>No files here yet</h3><p>Upload or receive a file to see it here.</p></div>
  return (
    <div className="file-table">
      <div className="file-row file-head"><span>Name</span><span>Size</span><span>Uploaded</span><span /></div>
      {files.map(file=><div className="file-row" key={file._id}>
        <div className="file-name"><div className="file-icon doc"><FileText size={18}/></div><strong>{file.originalName}</strong></div>
        <span>{formatBytes(file.fileSize)}</span><span>{new Date(file.createdAt).toLocaleDateString()}</span>
        <div className="row-actions"><button title="Download" onClick={()=>download(file._id)}><Download/></button>{onRename&&<button title="Rename" onClick={()=>onRename(file)}>Rename</button>}{onDelete&&<button title="Delete" onClick={()=>onDelete(file)}><Trash2/></button>}</div>
      </div>)}
    </div>
  )
}

function FilesPage() {
  const [files,setFiles]=useState([])
  const [search,setSearch]=useState('')
  const [type,setType]=useState('')
  const [sort,setSort]=useState('newest')
  const [uploading,setUploading]=useState(false)
  const [toast,setToast]=useState('')
  const [shareFile,setShareFile]=useState(null)
  const [renameFile,setRenameFile]=useState(null)
  const [deleteFile,setDeleteFile]=useState(null)
  const load=()=>api.get('/files',{params:{search,type,sort}}).then(({data})=>setFiles(data)).catch(()=>{})
  useEffect(()=>{load()},[search,type,sort])
  const upload=async(e)=>{
    const file=e.target.files?.[0]; if(!file)return
    const form=new FormData(); form.append('file',file)
    setUploading(true)
    try{await api.post('/files/upload',form,{headers:{'Content-Type':'multipart/form-data'}});setToast('File uploaded successfully');load()}
    catch(err){setToast(err.response?.data?.message||'Upload failed')}
    finally{setUploading(false);e.target.value=''}
  }
  const remove=async()=>{
    try{await api.delete(`/files/${deleteFile._id}`);setToast('File deleted');setDeleteFile(null);load()}
    catch(err){setToast(err.response?.data?.message||'Could not delete file')}
  }
  const rename=async(e)=>{
    e.preventDefault()
    const name=new FormData(e.target).get('name')
    try{await api.put(`/files/${renameFile._id}`,{originalName:name});setToast('File renamed');setRenameFile(null);load()}
    catch(err){setToast(err.response?.data?.message||'Could not rename file')}
  }
  return (
    <AppLayout>
      {toast&&<div className="toast">{toast}<button onClick={()=>setToast('')}><X size={15}/></button></div>}
      <div className="page-heading"><div><div className="eyebrow">FILE MANAGER</div><h1>My files</h1></div><label className="button primary upload-button"><Upload size={17}/>{uploading?'Uploading…':'Upload file'}<input type="file" onChange={upload} disabled={uploading}/></label></div>
      <div className="toolbar">
        <label className="search-box"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search files"/></label>
        <select value={type} onChange={e=>setType(e.target.value)}><option value="">All types</option><option value="pdf">PDF</option><option value="images">Images</option><option value="documents">Documents</option><option value="videos">Videos</option><option value="spreadsheets">Spreadsheets</option><option value="other">Other</option></select>
        <select value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">File name</option><option value="size">Largest first</option></select>
      </div>
      <section className="panel"><FileTable files={files} onDelete={setDeleteFile} onRename={setRenameFile}/><button className="hidden-share-trigger" onClick={()=>files[0]&&setShareFile(files[0])}/></section>
      {files.length>0&&<section className="quick-share-row"><span>Select a file below to manage secure sharing</span>{files.map(f=><button key={f._id} onClick={()=>setShareFile(f)}><Share2/> Share {f.originalName}</button>)}</section>}
      {shareFile&&<ShareModal file={shareFile} close={()=>setShareFile(null)}/>}
      {renameFile&&<Modal title="Rename file" close={()=>setRenameFile(null)}><form onSubmit={rename} className="modal-form"><label>File name<input name="name" defaultValue={renameFile.originalName} required/></label><button className="button primary">Save name</button></form></Modal>}
      {deleteFile&&<Modal title="Delete file?" close={()=>setDeleteFile(null)}><p>“{deleteFile.originalName}” will be permanently removed.</p><div className="modal-actions"><button className="button ghost" onClick={()=>setDeleteFile(null)}>Cancel</button><button className="button danger" onClick={remove}>Delete</button></div></Modal>}
    </AppLayout>
  )
}

function Modal({title,close,children}){return <div className="modal-backdrop" onMouseDown={close}><div className="modal" onMouseDown={e=>e.stopPropagation()}><div className="modal-heading"><h2>{title}</h2><button onClick={close}><X/></button></div>{children}</div></div>}

function ShareModal({file,close}) {
  const [publicLink,setPublicLink]=useState(false),[email,setEmail]=useState(''),[permission,setPermission]=useState('viewer'),[expires,setExpires]=useState(''),[password,setPassword]=useState('')
  const [message,setMessage]=useState('')
  const submit=async(e)=>{
    e.preventDefault()
    try{const {data}=await api.post('/shares',{fileId:file._id,email:publicLink?undefined:email,isPublic:publicLink,permission,expiresAt:expires||undefined,password:publicLink?password:undefined});setMessage(publicLink?`${window.location.origin}/share/${data.shareToken}`:'File shared successfully')}
    catch(err){setMessage(err.response?.data?.message||'Could not create share')}
  }
  return <Modal title={`Share ${file.originalName}`} close={close}><form className="modal-form" onSubmit={submit}><label className="check-label"><input type="checkbox" checked={publicLink} onChange={e=>setPublicLink(e.target.checked)}/> Create public link</label>{!publicLink&&<label>Recipient email<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required={!publicLink}/></label>}<label>Permission<select value={permission} onChange={e=>setPermission(e.target.value)}><option value="viewer">Viewer</option><option value="editor">Editor</option></select></label><label>Expiration date<input type="datetime-local" value={expires} onChange={e=>setExpires(e.target.value)}/></label>{publicLink&&<label>Optional password<input type="password" value={password} onChange={e=>setPassword(e.target.value)}/></label>}<button className="button primary">Create share</button>{message&&<div className={message.startsWith('http')?'success-box':'form-error'}>{message}</div>}</form></Modal>
}

function SharedPage(){
  const [sent,setSent]=useState([]),[received,setReceived]=useState([]),[tab,setTab]=useState('sent'),[toast,setToast]=useState('')
  const load=()=>Promise.all([api.get('/shares/sent'),api.get('/shares/received')]).then(([s,r])=>{setSent(s.data);setReceived(r.data)})
  useEffect(()=>{load()},[])
  const revoke=async(id)=>{await api.delete(`/shares/${id}`);setToast('Share revoked');load()}
  const download=async(id)=>{const r=await api.get(`/shares/${id}/download`,{responseType:'blob'});const u=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=u;a.download='download';a.click();URL.revokeObjectURL(u)}
  const items=tab==='sent'?sent:received
  return <AppLayout>{toast&&<div className="toast">{toast}</div>}<div className="page-heading"><div><div className="eyebrow">COLLABORATION</div><h1>Shared files</h1></div></div><div className="tabs"><button className={tab==='sent'?'active':''} onClick={()=>setTab('sent')}>Shared by me</button><button className={tab==='received'?'active':''} onClick={()=>setTab('received')}>Shared with me</button></div><section className="panel">{items.length?<div className="file-table"><div className="file-row file-head"><span>Name</span><span>{tab==='sent'?'Recipient':'Owner'}</span><span>Permission</span><span/></div>{items.map(s=><div className="file-row" key={s._id}><div className="file-name"><div className="file-icon doc"><FileText/></div><strong>{s.file?.originalName}</strong></div><span>{tab==='sent'?(s.sharedWith?.name||'Public link'):(s.owner?.name||'Unknown')}</span><span>{s.permission}</span><div className="row-actions">{tab==='received'&&<button onClick={()=>download(s._id)}><Download/></button>}{tab==='sent'&&<button onClick={()=>revoke(s._id)} disabled={s.revoked}>{s.revoked?'Revoked':'Revoke'}</button>}</div></div>)}</div>:<div className="empty-state"><Share2/><h3>No shared files</h3><p>Share a file from My files to get started.</p></div>}</section></AppLayout>
}

function PublicShare(){
  const token=window.location.pathname.split('/').pop()
  const [info,setInfo]=useState(null),[error,setError]=useState(''),[password,setPassword]=useState('')
  useEffect(()=>{api.get(`/shares/public/${token}`).then(({data})=>setInfo(data)).catch(err=>setError(err.response?.data?.message||'Link unavailable'))},[token])
  const download=async(e)=>{
    e.preventDefault()
    try{const r=await api.post(`/shares/public/${token}/download`,{password},{responseType:'blob'});const u=URL.createObjectURL(r.data);const a=document.createElement('a');a.href=u;a.download=info.name;a.click();URL.revokeObjectURL(u)}
    catch(err){setError(err.response?.data?.message||'Download failed')}
  }
  return <><Navbar/><main className="public-share-page"><div className="public-share-card">{error?<div className="empty-state"><X/><h2>Unable to open link</h2><p>{error}</p></div>:info?<><div className="file-icon doc large"><FileText/></div><div className="eyebrow">SHARED FILE</div><h1>{info.name}</h1><p>{formatBytes(info.size)} · {info.mimeType}</p>{info.passwordProtected?<form onSubmit={download} className="modal-form"><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></label><button className="button primary"><Download/>Download file</button></form>:<form onSubmit={download}><button className="button primary large"><Download/>Download file</button></form>}</>:<div className="loading"><span/></div>}</div></main></>
}

function ProfilePage(){
  const {user,setUser}=useAuth()
  const [form,setForm]=useState({name:user?.name||'',email:user?.email||''}),[password,setPassword]=useState({currentPassword:'',newPassword:''}),[message,setMessage]=useState('')
  const save=async(e)=>{e.preventDefault();const data=new FormData(e.currentTarget);try{const res=await api.put('/users/profile',data);setUser(res.data);localStorage.setItem('echoshare_user',JSON.stringify(res.data));setMessage('Profile updated')}catch(err){setMessage(err.response?.data?.message||'Update failed')}}
  const changePassword=async(e)=>{e.preventDefault();try{await api.put('/users/change-password',password);setMessage('Password changed');setPassword({currentPassword:'',newPassword:''})}catch(err){setMessage(err.response?.data?.message||'Password change failed')}}
  return <AppLayout><div className="page-heading"><div><div className="eyebrow">ACCOUNT</div><h1>Profile settings</h1></div></div><div className="profile-grid"><section className="panel"><h2>Personal information</h2><form className="modal-form" onSubmit={save}><label>Full name<input name="name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input name="email" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Profile picture<input name="profileImage" type="file" accept="image/png,image/jpeg"/></label><button className="button primary">Save changes</button></form></section><section className="panel"><h2>Change password</h2><form className="modal-form" onSubmit={changePassword}><label>Current password<input type="password" value={password.currentPassword} onChange={e=>setPassword({...password,currentPassword:e.target.value})} required/></label><label>New password<input type="password" value={password.newPassword} onChange={e=>setPassword({...password,newPassword:e.target.value})} required/></label><button className="button primary">Update password</button></form></section></div>{message&&<div className="toast">{message}<button onClick={()=>setMessage('')}><X size={15}/></button></div>}</AppLayout>
}

function NotificationsPage(){
  const [items,setItems]=useState([])
  const load=()=>api.get('/notifications').then(({data})=>setItems(data)).catch(()=>{})
  useEffect(()=>{load()},[])
  const read=async(id)=>{await api.put(`/notifications/${id}/read`);load()}
  const remove=async(id)=>{await api.delete(`/notifications/${id}`);load()}
  return <AppLayout><div className="page-heading"><div><div className="eyebrow">ACTIVITY</div><h1>Notifications</h1></div></div><section className="panel notification-list">{items.length?items.map(n=><article className={n.isRead?'notification':'notification unread'} key={n._id}><div className="stat-icon"><Bell/></div><div><strong>{n.message}</strong><small>{new Date(n.createdAt).toLocaleString()}</small></div><div className="row-actions">{!n.isRead&&<button onClick={()=>read(n._id)}>Mark read</button>}<button onClick={()=>remove(n._id)}><Trash2/></button></div></article>):<div className="empty-state"><Bell/><h3>You’re all caught up</h3><p>New account and sharing activity will appear here.</p></div>}</section></AppLayout>
}

function AdminPage(){
  const [stats,setStats]=useState(null),[users,setUsers]=useState([]),[search,setSearch]=useState('')
  useEffect(()=>{Promise.all([api.get('/admin/dashboard'),api.get('/admin/users',{params:{search}})]).then(([s,u])=>{setStats(s.data);setUsers(u.data)}).catch(()=>{})},[search])
  const toggle=async(u)=>{const r=await api.put(`/admin/users/${u._id}/status`,{isActive:!u.isActive});setUsers(users.map(x=>x._id===r.data._id?r.data:x))}
  return <AppLayout><div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h1>Admin dashboard</h1></div></div>{stats&&<div className="stats-grid"><article className="stat-card"><div><span>Registered users</span><strong>{stats.users}</strong></div><Users/></article><article className="stat-card"><div><span>Uploaded files</span><strong>{stats.files}</strong></div><FolderOpen/></article><article className="stat-card"><div><span>Share records</span><strong>{stats.shares}</strong></div><Share2/></article><article className="stat-card"><div><span>Storage used</span><strong>{formatBytes(stats.storageBytes)}</strong></div><HardDrive/></article></div>}<section className="panel"><div className="panel-heading"><h2>Users</h2><label className="search-box"><Search/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search users"/></label></div><div className="file-table"><div className="file-row file-head"><span>User</span><span>Role</span><span>Status</span><span/></div>{users.map(u=><div className="file-row" key={u._id}><div className="file-name"><div className="avatar">{u.name.charAt(0)}</div><div><strong>{u.name}</strong><small>{u.email}</small></div></div><span>{u.role}</span><span className={u.isActive?'status':'status inactive'}>{u.isActive?'Active':'Disabled'}</span><button className="button ghost" onClick={()=>toggle(u)}>{u.isActive?'Disable':'Reactivate'}</button></div>)}</div></section></AppLayout>
}

export default function App(){
  return <AuthProvider><BrowserRouter><Routes><Route path="/" element={<Landing/>}/><Route path="/login" element={<AuthPage mode="login"/>}/><Route path="/register" element={<AuthPage mode="register"/>}/><Route path="/share/:token" element={<PublicShare/>}/><Route path="/dashboard" element={<ProtectedRoute><Dashboard/></ProtectedRoute>}/><Route path="/files" element={<ProtectedRoute><FilesPage/></ProtectedRoute>}/><Route path="/shared" element={<ProtectedRoute><SharedPage/></ProtectedRoute>}/><Route path="/profile" element={<ProtectedRoute><ProfilePage/></ProtectedRoute>}/><Route path="/notifications" element={<ProtectedRoute><NotificationsPage/></ProtectedRoute>}/><Route path="/admin" element={<ProtectedRoute admin><AdminPage/></ProtectedRoute>}/><Route path="*" element={<Navigate to="/" replace/>}/></Routes></BrowserRouter></AuthProvider>
}
