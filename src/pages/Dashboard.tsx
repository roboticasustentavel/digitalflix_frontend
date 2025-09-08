import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Search, User, LogOut, Play, PlayCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import VideoPlayer from "@/components/VideoPlayer";
import api from "@/lib/api";
import type { Movie } from "@/lib/api"; // usa a interface já definida

type MoviesResponse =
  | {
      page: number;
      pageSize: number;
      total: number;
      totalPages: number;
      items: Movie[];
    }
  | Movie[];

// Normaliza os campos vindos do backend para evitar tipos mistos
function normalizeMovies(list: any[]): Movie[] {
  return (list || []).map((m) => ({
    id: m.id ?? m._id ?? undefined,
    title: typeof m.title === "string" ? m.title : String(m.title ?? ""),
    genre: typeof m.genre === "string" ? m.genre : String(m.genre ?? ""),
    rating:
      typeof m.rating === "number"
        ? m.rating
        : Number.isNaN(Number(m.rating))
        ? 0
        : Number(m.rating),
    image: typeof m.image === "string" ? m.image : String(m.image ?? ""),
    featured: Boolean(m.featured),
    description:
      typeof m.description === "string"
        ? m.description
        : String(m.description ?? ""),
    year:
      typeof m.year === "number"
        ? m.year
        : Number.isNaN(Number(m.year))
        ? undefined
        : Number(m.year),
    trailerUrl:
      typeof m.trailerUrl === "string"
        ? m.trailerUrl
        : String(m.trailerUrl ?? ""),
  }));
}

const Dashboard = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [movies, setMovies] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedTrailer, setSelectedTrailer] = useState<{
    url: string;
    title: string;
  } | null>(null);
  const navigate = useNavigate();

  // Aplica token salvo (se houver)
  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (saved) {
      api.defaults.headers.common.Authorization = `Bearer ${saved}`;
    }
  }, []);

  const featuredMovies = useMemo(
    () => movies.filter((m) => Boolean(m?.featured)),
    [movies]
  );

  async function fetchMovies(term?: string) {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const { data } = await api.get<MoviesResponse>("/movies", {
        params: {
          search: term && term.trim() ? term.trim() : undefined,
          page: 1,
          pageSize: 24,
        },
      });

      const rawList = Array.isArray(data) ? data : data.items;
      const list = normalizeMovies(rawList ?? []);
      setMovies(list);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        // sem autorização: volta pro login
        navigate("/");
        return;
      }
      console.error("Erro ao carregar filmes:", err);
      setErrorMsg(
        err?.response?.data?.error ||
          err?.message ||
          "Erro ao carregar filmes. Tente novamente."
      );
      setMovies([]); // mantém estado consistente
    } finally {
      setIsLoading(false);
    }
  }

  // Carregar inicialmente
  useEffect(() => {
    fetchMovies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Buscar no servidor quando o usuário digitar (debounce leve)
  useEffect(() => {
    const t = setTimeout(() => {
      fetchMovies(searchTerm);
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  const handleLogout = () => {
    // opcional: limpar token
    // localStorage.removeItem("token");
    // delete api.defaults.headers.common.Authorization;
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/80 backdrop-blur-sm border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-primary">Digitalflix</h1>

          <div className="flex items-center gap-4">
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar filmes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-input border-border"
              />
            </div>

            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>

            <Button variant="outline" onClick={() => navigate("/admin")}>
              Admin
            </Button>

            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        {!searchTerm && featuredMovies.length > 0 && (
          <section className="mb-12">
            <div className="relative rounded-lg overflow-hidden bg-gradient-card shadow-card">
              <div className="absolute inset-0 bg-gradient-to-r from-background/80 to-background/20 z-10" />
              <img
                src={featuredMovies[0]?.image || "/placeholder.svg"}
                alt="Filme em destaque"
                className="w-full h-96 object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                }}
              />
              <div className="absolute bottom-0 left-0 p-8 z-20">
                <h2 className="text-4xl font-bold mb-2">
                  {featuredMovies[0]?.title || "Título indisponível"}
                </h2>
                <p className="text-lg text-muted-foreground mb-4">
                  {featuredMovies[0]?.genre || "Gênero"}
                </p>
                <div className="flex gap-4">
                  <Button variant="netflix" size="lg">
                    <Play className="mr-2 h-5 w-5" />
                    Assistir Agora
                  </Button>
                  <Button variant="netflix-outline" size="lg">
                    Mais Informações
                  </Button>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Feedback de erro */}
        {errorMsg && (
          <div className="mb-6 text-sm text-red-500 border border-red-500/30 rounded p-3 bg-red-500/5">
            {errorMsg}
          </div>
        )}

        {/* Movies Grid */}
        <section>
          <h3 className="text-2xl font-bold mb-6">
            {searchTerm
              ? `Resultados para "${searchTerm}"`
              : "Catálogo de Filmes"}
          </h3>

          {isLoading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Carregando filmes…</p>
            </div>
          ) : movies.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-xl text-muted-foreground mb-4">
                Nenhum filme encontrado
                {searchTerm ? ` para "${searchTerm}"` : ""}
              </p>
              <Button
                variant="netflix-outline"
                onClick={() => navigate("/not-found")}
              >
                Ver página de conteúdo não encontrado
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {movies.map((movie) => (
                <Card
                  key={String(movie.id)}
                  className="group hover:scale-105 transition-all duration-300 bg-card border-border hover:shadow-netflix cursor-pointer overflow-hidden"
                >
                  <div className="relative">
                    <img
                      src={movie.image || "/placeholder.svg"}
                      alt={movie.title || "Filme"}
                      className="w-full h-64 object-cover group-hover:brightness-110 transition-all duration-300"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex gap-2">
                      <Button variant="netflix" size="sm" className="flex-1">
                        <Play className="mr-2 h-4 w-4" />
                        Assistir
                      </Button>
                      {movie.trailerUrl ? (
                        <Button
                          variant="netflix-outline"
                          size="sm"
                          className="flex-1"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTrailer({
                              url: movie.trailerUrl || "",
                              title: movie.title || "Trailer",
                            });
                          }}
                        >
                          <PlayCircle className="mr-2 h-4 w-4" />
                          Trailer
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-lg mb-1">
                      {movie.title || "Sem título"}
                    </h4>
                    <p className="text-muted-foreground text-sm mb-2">
                      {movie.genre || "—"}
                    </p>
                    <div className="flex items-center justify-between">
                      <span className="text-primary font-medium">
                        ★ {movie.rating ?? 0}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {movie.year ?? "—"}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </main>

      <VideoPlayer
        isOpen={!!selectedTrailer}
        onClose={() => setSelectedTrailer(null)}
        videoUrl={selectedTrailer?.url || ""}
        title={selectedTrailer?.title || ""}
      />
    </div>
  );
};

export default Dashboard;
