const fs = require('fs');
const filePath = 'src/app/panel/exams/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

function replaceText(src, target, replacement) {
  if (src.includes(target)) {
    return src.replace(target, replacement);
  }
  const targetCRLF = target.replace(/\n/g, '\r\n');
  const replacementCRLF = replacement.replace(/\n/g, '\r\n');
  if (src.includes(targetCRLF)) {
    return src.replace(targetCRLF, replacementCRLF);
  }
  console.log('Target not found for: ' + target.substring(0, 100));
  return src;
}

// 1. Update lucide-react imports and activeTab type state
const targetImports = `import { Shield, Link2, FileText, CheckCircle2, AlertTriangle, Users, Award, ClipboardList, Trash2, Search, ExternalLink, Download, BarChart2 } from "lucide-react";`;
const replacementImports = `import { Shield, Link2, FileText, CheckCircle2, AlertTriangle, Users, Award, ClipboardList, Trash2, Search, ExternalLink, Download, BarChart2, Check } from "lucide-react";`;

content = replaceText(content, targetImports, replacementImports);

const targetTabState = `  const [activeTab, setActiveTab] = useState<"results" | "create" | "permissions">("results");`;
const replacementTabState = `  const [activeTab, setActiveTab] = useState<"results" | "create" | "permissions" | "questions">("results");`;

content = replaceText(content, targetTabState, replacementTabState);

// 2. Update states and useEffects block
const targetStatesBlock = `  const [newPermissionUserId, setNewPermissionUserId] = useState("");
  const [tenantUsers, setTenantUsers] = useState<any[]>([]);

  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [resultDetail, setResultDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");

  useEffect(() => {
    fetchResults();
    fetchLinks();
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then(res => res.ok ? res.json() : { tenants: [] })
        .then(data => {
          if (data.tenants && Array.isArray(data.tenants)) {
            setTenants(data.tenants);
            if (data.tenants.length > 0) {
              setSelectedTenantId(data.tenants[0].id);
            }
          }
        });
    }
  }, [session, isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin) {
      fetchPermissions();
      fetchTenantUsers();
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin && selectedTenantId) {
      fetchPermissions(selectedTenantId);
      fetchTenantUsers(selectedTenantId);
    }
  }, [isSuperAdmin, selectedTenantId]);`;

const replacementStatesBlock = `  const [tenantUsers, setTenantUsers] = useState<any[]>([]);

  const [selectedResult, setSelectedResult] = useState<any>(null);
  const [resultDetail, setResultDetail] = useState<any>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const isSuperAdmin = (session?.user as any)?.role === "SUPER_ADMIN";
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");

  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  
  const [allQuestions, setAllQuestions] = useState<any[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  useEffect(() => {
    fetchResults();
    fetchLinks();
  }, []);

  useEffect(() => {
    if (isSuperAdmin) {
      fetch("/api/admin/tenants")
        .then(res => res.ok ? res.json() : { tenants: [] })
        .then(data => {
          if (data.tenants && Array.isArray(data.tenants)) {
            setTenants(data.tenants);
            if (data.tenants.length > 0) {
              setSelectedTenantId(data.tenants[0].id);
            }
          }
        });
    }
  }, [session, isSuperAdmin]);

  useEffect(() => {
    if (!isSuperAdmin) {
      fetchPermissions();
      fetchTenantUsers();
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    if (isSuperAdmin && selectedTenantId) {
      fetchPermissions(selectedTenantId);
      fetchTenantUsers(selectedTenantId);
    }
  }, [isSuperAdmin, selectedTenantId]);

  useEffect(() => {
    if (activeTab === "questions" && isSuperAdmin) {
      fetchAllQuestions();
    }
  }, [activeTab, isSuperAdmin]);

  const filteredUsers = tenantUsers.filter((u: any) => {
    const fullName = (u.firstName || "" + " " + u.lastName || "").toLowerCase();
    const query = userSearchQuery.toLowerCase();
    return fullName.includes(query) || (u.email && u.email.toLowerCase().includes(query)) || (u.username && u.username.toLowerCase().includes(query));
  });

  const fetchAllQuestions = () => {
    setLoadingQuestions(true);
    fetch("/api/admin/exams/questions")
      .then(res => res.ok ? res.json() : { success: false, questions: [] })
      .then(data => {
        if (data.success) {
          setAllQuestions(data.questions);
        }
      })
      .finally(() => setLoadingQuestions(false));
  };`;

content = replaceText(content, targetStatesBlock, replacementStatesBlock);

// 3. Update fetchPermissions & fetchTenantUsers (avoiding backticks)
const targetFetch = `  const fetchPermissions = (tenantId?: string) => {
    const url = tenantId ? \`/api/exams/permissions?tenantId=\${tenantId}\` : "/api/exams/permissions";
    fetch(url)
      .then(res => res.ok ? res.json() : { success: false, permissions: [] })
      .then(data => {
        if (data.success) setPermissions(data.permissions);
      });
  };

  const fetchTenantUsers = (tenantId?: string) => {
    const url = tenantId ? \`/api/employees?tenantId=\${tenantId}\` : "/api/employees";
    fetch(url)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          setTenantUsers(data.filter((e: any) => e.userId));
        } else {
          setTenantUsers([]);
        }
      })
      .catch(() => setTenantUsers([]));
  };`;

const replacementFetch = `  const fetchPermissions = (tenantId?: string) => {
    const url = tenantId ? "/api/exams/permissions?tenantId=" + tenantId : "/api/exams/permissions";
    fetch(url)
      .then(res => res.ok ? res.json() : { success: false, permissions: [] })
      .then(data => {
        if (data.success) setPermissions(data.permissions);
      });
  };

  const fetchTenantUsers = (tenantId?: string) => {
    const url = tenantId ? "/api/employees?tenantId=" + tenantId : "/api/employees";
    fetch(url)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          setTenantUsers(data.filter((e: any) => e.userId));
        } else {
          setTenantUsers([]);
        }
      })
      .catch(() => setTenantUsers([]));
  };`;

content = replaceText(content, targetFetch, replacementFetch);

// 4. Update handleAddPermission (avoiding backticks)
const targetAddPermission = `  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPermissionUserId) return;
    try {
      const res = await fetch("/api/exams/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          userId: newPermissionUserId,
          tenantId: isSuperAdmin ? selectedTenantId : undefined
        })
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success("Modül sorumlusu başarıyla atandı.");
        setNewPermissionUserId("");
        fetchPermissions(isSuperAdmin ? selectedTenantId : undefined);
      }
    } catch (e) {
      toast.error("Yetkilendirme hatası.");
    }
  };

  const handleDeletePermission = async (userId: string) => {
    if (!confirm("Bu kullanıcının sınav sorumlusu yetkisini kaldırmak istediğinize emin misiniz?")) return;
    try {
      const url = isSuperAdmin
        ? \`/api/exams/permissions?userId=\${userId}&tenantId=\${selectedTenantId}\`
        : \`/api/exams/permissions?userId=\${userId}\`;
      const res = await fetch(url, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Sorumlu yetkisi kaldırıldı.");
        fetchPermissions(isSuperAdmin ? selectedTenantId : undefined);
      }
    } catch (e) {
      toast.error("Hata oluştu.");
    }
  };`;

const replacementAddPermission = `  const handleAddPermission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUserIds.length === 0) return;
    try {
      const res = await fetch("/api/exams/permissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          userIds: selectedUserIds,
          tenantId: isSuperAdmin ? selectedTenantId : undefined
        })
      });
      const data = await res.json();
      if (data.error) {
        toast.error(data.error);
      } else {
        toast.success("Sınav sorumlusu/sorumluları başarıyla atandı.");
        setSelectedUserIds([]); // Clear checkboxes
        fetchPermissions(isSuperAdmin ? selectedTenantId : undefined);
      }
    } catch (e) {
      toast.error("Yetkilendirme hatası.");
    }
  };

  const handleDeletePermission = async (userId: string) => {
    if (!confirm("Bu kullanıcının sınav sorumlusu yetkisini kaldırmak istediğinize emin misiniz?")) return;
    try {
      const url = isSuperAdmin
        ? "/api/exams/permissions?userId=" + userId + "&tenantId=" + selectedTenantId
        : "/api/exams/permissions?userId=" + userId;
      const res = await fetch(url, {
        method: "DELETE"
      });
      const data = await res.json();
      if (data.success) {
        toast.success("Sorumlu yetkisi kaldırıldı.");
        fetchPermissions(isSuperAdmin ? selectedTenantId : undefined);
      }
    } catch (e) {
      toast.error("Hata oluştu.");
    }
  };`;

content = replaceText(content, targetAddPermission, replacementAddPermission);

// 5. Update Tab Header Buttons
const targetTabButtons = `        <div className="flex gap-2">
          {["results", "create", "permissions"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              className={\`px-4 py-2.5 rounded-xl font-bold text-xs transition-all \${
                activeTab === tab ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 border border-white/5 hover:text-white'
              }\`}
            >
              {tab === "results" ? "Sınav Sonuçları" : tab === "create" ? "Sınav Linki Oluştur" : "Modül Sorumluları"}
            </button>
          ))}
        </div>`;

const replacementTabButtons = `        <div className="flex gap-2">
          {[
            { id: "results", label: "Sınav Sonuçları" },
            { id: "create", label: "Sınav Linki Oluştur" },
            { id: "permissions", label: "Modül Sorumluları" },
            ...(isSuperAdmin ? [{ id: "questions", label: "Soru Havuzu" }] : [])
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={"px-4 py-2.5 rounded-xl font-bold text-xs transition-all " + (
                activeTab === tab.id ? 'bg-indigo-600 text-white' : 'bg-slate-950 text-slate-400 border border-white/5 hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>`;

content = replaceText(content, targetTabButtons, replacementTabButtons);

// 6. Update Permissions Tab Form content and add Questions Tab View at the bottom
const targetPermissionsTab = `      {/* 3. SEKME: MODÜL SORUMLULARI */}
      {activeTab === "permissions" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-white/5 rounded-3xl p-6 space-y-6">
            <h3 className="text-lg font-black tracking-tight">Yeni Sınav Sorumlusu Ata</h3>
            <form onSubmit={handleAddPermission} className="space-y-4">
              {isSuperAdmin && (
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1.5">Şirket Seçin</label>
                  <select
                    required
                    value={selectedTenantId}
                    onChange={(e) => {
                      setSelectedTenantId(e.target.value);
                      setNewPermissionUserId("");
                    }}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all"
                  >
                    <option value="">Şirket Seçiniz...</option>
                    {tenants.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-500 mb-1.5">Şirket Çalışanı Seçin</label>
                <select
                  required
                  value={newPermissionUserId}
                  onChange={(e) => setNewPermissionUserId(e.target.value)}
                  disabled={isSuperAdmin && !selectedTenantId}
                  className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
                >
                  <option value="">
                    {isSuperAdmin && !selectedTenantId ? "Lütfen Önce Şirket Seçin..." : "Seçim Yapınız..."}
                  </option>
                  {tenantUsers.map((u: any) => (
                    <option key={u.userId} value={u.userId}>
                      {u.firstName} {u.lastName} ({u.email || u.username})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                disabled={isSuperAdmin && !selectedTenantId}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
              >
                Sorumlu Olarak Ekle
              </button>
            </form>
          </div>`;

const replacementPermissionsTab = `      {/* 3. SEKME: MODÜL SORUMLULARI */}
      {activeTab === "permissions" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-900 border border-white/5 rounded-3xl p-6 space-y-6">
            <h3 className="text-lg font-black tracking-tight">Yeni Sınav Sorumlusu Ata</h3>
            <form onSubmit={handleAddPermission} className="space-y-4">
              {isSuperAdmin && (
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-500 mb-1.5">Şirket Seçin</label>
                  <select
                    required
                    value={selectedTenantId}
                    onChange={(e) => {
                      setSelectedTenantId(e.target.value);
                      setSelectedUserIds([]);
                    }}
                    className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-3.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all"
                  >
                    <option value="">Şirket Seçiniz...</option>
                    {tenants.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="space-y-2">
                <label className="block text-[10px] font-black uppercase text-slate-500">
                  Şirket Çalışanlarını Seçin
                </label>
                <input
                  type="text"
                  placeholder="Çalışan ara..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  disabled={isSuperAdmin && !selectedTenantId}
                  className="w-full bg-slate-950 border border-white/5 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all disabled:opacity-50"
                />
                
                <div className="bg-slate-950 border border-white/5 rounded-xl p-3 max-h-48 overflow-y-auto space-y-1.5 scrollbar-thin scrollbar-thumb-slate-800">
                  {isSuperAdmin && !selectedTenantId ? (
                    <div className="text-center text-xs text-slate-500 py-4 font-bold">Lütfen önce şirket seçin.</div>
                  ) : filteredUsers.length === 0 ? (
                    <div className="text-center text-xs text-slate-500 py-4 font-bold">Çalışan bulunamadı.</div>
                  ) : (
                    filteredUsers.map((u: any) => {
                      const isChecked = selectedUserIds.includes(u.userId);
                      return (
                        <label key={u.userId} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-lg cursor-pointer transition-all">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setSelectedUserIds(selectedUserIds.filter(id => id !== u.userId));
                              } else {
                                setSelectedUserIds([...selectedUserIds, u.userId]);
                              }
                            }}
                            className="rounded border-white/10 bg-slate-900 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950"
                          />
                          <span className="text-xs text-slate-300">
                            {u.firstName} {u.lastName} <span className="text-slate-500">({"(" + (u.email || u.username) + ")"})</span>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
              <button
                type="submit"
                disabled={(isSuperAdmin && !selectedTenantId) || selectedUserIds.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition-all text-xs"
              >
                {selectedUserIds.length > 0 ? (selectedUserIds.length + " Sorumlu Olarak Ekle") : "Sorumlu Olarak Ekle"}
              </button>
            </form>
          </div>`;

content = replaceText(content, targetPermissionsTab, replacementPermissionsTab);

// 6. Add Questions View block at the end of the tabs markup
const targetEndTabDiv = `        </div>
      )}
    </div>
  );
}`;

const replacementEndTabDiv = `        </div>
      )}

      {/* 4. SEKME: SORU HAVUZU */}
      {activeTab === "questions" && isSuperAdmin && (
        <div className="bg-slate-900 border border-white/5 rounded-3xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white/5 pb-4">
            <div>
              <h3 className="text-lg font-black tracking-tight">Soru Havuzu Raporu</h3>
              <p className="text-xs text-slate-400 mt-1">Sistemdeki tüm sınav sorularını, zorluk derecelerini ve doğru cevap anahtarlarını inceleyin.</p>
            </div>
            <button
              onClick={fetchAllQuestions}
              disabled={loadingQuestions}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-indigo-600/20"
            >
              {loadingQuestions ? "Yükleniyor..." : "Yenile"}
            </button>
          </div>

          {loadingQuestions ? (
            <div className="text-center py-12 text-slate-400 text-sm">Sorular yükleniyor...</div>
          ) : allQuestions.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">Hiç soru bulunamadı.</div>
          ) : (
            <div className="space-y-8">
              {["ENGLISH", "GERMAN", "GENERAL_KNOWLEDGE", "GENERAL_ABILITY"].map(type => {
                const typeQuestions = allQuestions.filter(q => q.exam.type === type);
                if (typeQuestions.length === 0) return null;

                const getFriendlyTypeName = (t: string) => {
                  switch (t) {
                    case "ENGLISH": return "İngilizce Dil Sınavı";
                    case "GERMAN": return "Almanca Dil Sınavı";
                    case "GENERAL_KNOWLEDGE": return "Genel Kültür Testi";
                    case "GENERAL_ABILITY": return "Genel Yetenek Testi";
                    default: return t;
                  }
                };

                return (
                  <div key={type} className="space-y-4">
                    <h4 className="text-sm font-black text-indigo-400 uppercase tracking-wider border-l-4 border-indigo-500 pl-3">
                      {getFriendlyTypeName(type)} ({typeQuestions.length} Soru)
                    </h4>

                    <div className="grid grid-cols-1 gap-6">
                      {typeQuestions.map((q: any) => {
                        return (
                          <div key={q.id} className="bg-slate-950 border border-white/5 rounded-2xl p-6 space-y-4">
                            <div className="flex justify-between items-start gap-4">
                              <span className="text-[10px] font-black uppercase bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-1 rounded-lg">
                                Soru {q.orderNo}
                              </span>
                              <span className={"text-[10px] font-black uppercase px-2.5 py-1 rounded-lg border " + (
                                q.difficulty === "EASY" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                                q.difficulty === "MEDIUM" ? "bg-amber-500/10 text-amber-400 border-amber-500/20" :
                                "bg-rose-500/10 text-rose-400 border-rose-500/20"
                              )}>
                                {q.difficulty === "EASY" ? "Kolay" : q.difficulty === "MEDIUM" ? "Orta" : "Zor"}
                              </span>
                            </div>

                            {q.paragraphText && (
                              <div className="bg-slate-900/50 border border-white/5 rounded-xl p-4 text-xs leading-relaxed text-slate-400">
                                <div className="text-indigo-400 font-bold mb-2">Okuma Parçası / Paragraf:</div>
                                {q.paragraphText}
                              </div>
                            )}

                            <div className="text-sm font-bold text-white leading-relaxed">{q.questionText}</div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                              {["A", "B", "C", "D", "E"].map(option => {
                                const optionText = q["option" + option];
                                if (!optionText) return null;
                                const isCorrect = q.correctOption === option;

                                return (
                                  <div
                                    key={option}
                                    className={"flex items-center gap-3 p-3.5 rounded-xl border transition-all text-xs " + (
                                      isCorrect 
                                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300 font-bold" 
                                        : "bg-slate-900/40 border-white/5 text-slate-400"
                                    )}
                                  >
                                    <span className={"w-6 h-6 rounded-lg flex items-center justify-center font-black text-[10px] " + (
                                      isCorrect 
                                        ? "bg-emerald-500 text-slate-950" 
                                        : "bg-slate-950 text-slate-500 border border-white/5"
                                    )}>
                                      {option}
                                    </span>
                                    <span>{optionText}</span>
                                    {isCorrect && (
                                      <Check className="w-4 h-4 text-emerald-400 ml-auto flex-shrink-0" />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}`;

content = replaceText(content, targetEndTabDiv, replacementEndTabDiv);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Successfully completed page.tsx update without backticks!');
