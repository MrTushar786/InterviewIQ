import Sidebar from '../component/Sidebar';
import AdminNavbar from '../component/navbar';
import AddMasterQuestion from '../../src/container/addMasterQuestion';
import '../css/admin.css';

function QuestionsPage() {
  return (
    <div className="admin-layout">
      <Sidebar />
      <div className="main-content">
        <AdminNavbar />
        <div className="dashboard-container">
          <h1>Questions Management</h1>
          <AddMasterQuestion />
        </div>
      </div>
    </div>
  );
}

export default QuestionsPage; 