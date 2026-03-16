import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const BACKEND = "https://caf61d7b-b4f1-4fc2-9d3c-6cbc9cf573e5-00-jjxw6xql2ai.sisko.replit.dev";

interface ThemePreset {
  name?: string;
  [key: string]: any;
}

interface StockData {
  symbol: string;
  company_name?: string;
  name_kr?: string;
  revenue?: number;
  net_income?: number;
  total_assets?: number;
  debt_ratio?: number;
  operating_margin?: number;
  [key: string]: any;
}

export default function Home() {
  const [themes, setThemes] = useState<Record<string, ThemePreset>>({});
  const [selectedTheme, setSelectedTheme] = useState<string>("");
  const [customSymbols, setCustomSymbols] = useState("");
  const [stocks, setStocks] = useState<StockData[]>([]);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState("theme");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`${BACKEND}/api/theme-presets`)
      .then((r) => r.json())
      .then((data) => setThemes(data))
      .catch((e) => {
        console.error("Theme load failed:", e);
        setError("백엔드 연결 실패. 서버 상태를 확인해주세요.");
      });
  }, []);

  const getThemeName = (preset: ThemePreset): string => {
    return preset.name || preset["\uC774\uB984"] || "알 수 없음";
  };

  const getThemeSymbols = (preset: ThemePreset): string[] => {
    return preset.symbols || preset["\uAE30\uD638"] || preset.stocks || [];
  };

  const loadStocks = async (symbols: string[]) => {
    if (symbols.length === 0) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${BACKEND}/api/multi-stocks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ symbols }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStocks(Array.isArray(data) ? data : data.stocks || []);
      setActiveTab("data");
    } catch (e: any) {
      setError(`데이터 로딩 실패: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleThemeClick = (key: string) => {
    setSelectedTheme(key);
    const symbols = getThemeSymbols(themes[key]);
    loadStocks(symbols);
  };

  const handleCustomLoad = () => {
    const symbols = customSymbols.split(",").map((s) => s.trim()).filter(Boolean);
    loadStocks(symbols);
  };

  const runAnalysis = async () => {
    if (stocks.length === 0) return;
    setAnalyzing(true);
    setError("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stocks }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setAnalysis(data.analysis || "분석 결과가 없습니다.");
      setActiveTab("analysis");
    } catch (e: any) {
      setError(`AI 분석 실패: ${e.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const formatNumber = (n: any) => {
    if (n == null || isNaN(n)) return "-";
    if (Math.abs(n) >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
    if (Math.abs(n) >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
    return n.toLocaleString();
  };

  const formatPercent = (n: any) => {
    if (n == null || isNaN(n)) return "-";
    return `${(n * 100).toFixed(1)}%`;
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-gradient-to-r from-purple-900/20 to-blue-900/20 p-6">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
          멀티 종목 AI 분석기
        </h1>
        <p className="text-muted-foreground mt-1">테마별 종목 비교 · 재무 데이터 · AI 투자 분석</p>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        {error && (
          <div className="mb-4 p-3 bg-red-900/30 border border-red-700 rounded-lg text-red-300">
            {error}
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="w-full mb-6">
            <TabsTrigger value="theme" className="flex-1">🎯 테마 선택</TabsTrigger>
            <TabsTrigger value="data" className="flex-1">📊 재무 데이터</TabsTrigger>
            <TabsTrigger value="analysis" className="flex-1">🤖 AI 분석</TabsTrigger>
          </TabsList>

          <TabsContent value="theme">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>📋 테마 프리셋</CardTitle>
                  <p className="text-sm text-muted-foreground">테마를 선택하면 관련 종목이 자동으로 로딩됩니다</p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {Object.entries(themes).map(([key, preset]) => (
                      <Button
                        key={key}
                        variant={selectedTheme === key ? "default" : "outline"}
                        className="h-auto py-3 flex flex-col"
                        onClick={() => handleThemeClick(key)}
                        disabled={loading}
                      >
                        <span className="font-semibold">{getThemeName(preset)}</span>
                        <span className="text-xs opacity-70">{getThemeSymbols(preset).length}개 종목</span>
                      </Button>
                    ))}
                  </div>
                  {Object.keys(themes).length === 0 && (
                    <p className="text-center text-muted-foreground py-8">테마 프리셋 로딩 중...</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>✏️ 직접 입력</CardTitle>
                  <p className="text-sm text-muted-foreground">종목 코드를 쉼표로 구분하여 입력</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Input
                    placeholder="AAPL, MSFT, GOOGL..."
                    value={customSymbols}
                    onChange={(e) => setCustomSymbols(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleCustomLoad()}
                  />
                  <Button className="w-full" onClick={handleCustomLoad} disabled={loading}>
                    {loading ? "로딩 중..." : "종목 불러오기"}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="data">
            {stocks.length > 0 ? (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>📊 재무 데이터 비교</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">{stocks.length}개 종목 로딩됨</p>
                  </div>
                  <Button onClick={runAnalysis} disabled={analyzing}>
                    {analyzing ? "분석 중..." : "🤖 AI 분석 실행"}
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>종목</TableHead>
                          <TableHead>회사명</TableHead>
                          <TableHead className="text-right">매출</TableHead>
                          <TableHead className="text-right">순이익</TableHead>
                          <TableHead className="text-right">총자산</TableHead>
                          <TableHead className="text-right">부채비율</TableHead>
                          <TableHead className="text-right">영업이익률</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stocks.map((stock) => (
                          <TableRow key={stock.symbol}>
                            <TableCell>
                              <Badge variant="outline">{stock.symbol}</Badge>
                            </TableCell>
                            <TableCell>{stock.name_kr || stock.company_name || "-"}</TableCell>
                            <TableCell className="text-right">{formatNumber(stock.revenue)}</TableCell>
                            <TableCell className="text-right">{formatNumber(stock.net_income)}</TableCell>
                            <TableCell className="text-right">{formatNumber(stock.total_assets)}</TableCell>
                            <TableCell className="text-right">{formatPercent(stock.debt_ratio)}</TableCell>
                            <TableCell className="text-right">{formatPercent(stock.operating_margin)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  <p className="text-lg">📭 아직 로딩된 종목이 없습니다</p>
                  <p className="mt-2">테마 선택 탭에서 테마를 선택하거나 종목 코드를 입력해주세요</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="analysis">
            {analysis ? (
              <Card>
                <CardHeader>
                  <CardTitle>🤖 AI 투자 분석 결과</CardTitle>
                  <p className="text-sm text-muted-foreground">Gemini AI 기반 종합 분석</p>
                </CardHeader>
                <CardContent>
                  <div className="prose prose-invert max-w-none whitespace-pre-wrap">{analysis}</div>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="py-16 text-center text-muted-foreground">
                  <p className="text-lg">🤖 아직 분석 결과가 없습니다</p>
                  <p className="mt-2">재무 데이터 탭에서 AI 분석 실행 버튼을 클릭해주세요</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <footer className="border-t border-border p-4 text-center text-sm text-muted-foreground mt-12">
        Multi-Stock AI Analyzer v1.0 · 투자 참고용이며 투자 결정의 책임은 본인에게 있습니다
      </footer>
    </div>
  );
}
