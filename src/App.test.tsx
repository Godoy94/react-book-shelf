import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";

const MOCK_SEARCH_RESPONSE = {
  numFound: 3,
  docs: [
    {
      key: "/works/OL1W",
      title: "Dom Casmurro",
      author_name: ["Machado de Assis"],
      first_publish_year: 1899,
      cover_i: 101,
      language: ["por", "eng"],
      edition_count: 150
    },
    {
      key: "/works/OL2W",
      title: "Clean Code",
      author_name: ["Robert C. Martin"],
      first_publish_year: 2008,
      cover_i: 202,
      language: ["eng"],
      edition_count: 45
    },
    {
      key: "/works/OL3W",
      title: "React na Prática",
      author_name: ["Carla Mendes"],
      first_publish_year: 2023,
      cover_i: undefined,
      language: ["por"],
      edition_count: 8
    }
  ]
};

const MOCK_WORK_DETAIL = {
  title: "Dom Casmurro",
  description: { value: "Clássico da literatura brasileira sobre memória e ciúme." },
  subjects: ["Literatura brasileira", "Realismo", "Clássicos"],
  first_publish_date: "1899"
};

function mockOpenLibrary() {
  return vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
    const url = String(input);
    if (url.includes("/search.json")) {
      return Promise.resolve(new Response(JSON.stringify(MOCK_SEARCH_RESPONSE), { status: 200 }));
    }
    if (url.includes("/works/OL1W.json")) {
      return Promise.resolve(new Response(JSON.stringify(MOCK_WORK_DETAIL), { status: 200 }));
    }
    return Promise.resolve(new Response("Not found", { status: 404 }));
  });
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App — Estante Aberta", () => {
  it("loads featured books on initial render", async () => {
    mockOpenLibrary();
    render(<App />);

    expect(screen.getByRole("heading", { name: "Estante Aberta" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();

    expect(await screen.findByText("Dom Casmurro")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Clean Code" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "React na Prática" })).toBeInTheDocument();
  });

  it("renders placeholder when a book has no coverId", async () => {
    mockOpenLibrary();
    render(<App />);

    await screen.findByRole("heading", { name: "React na Prática" });
    expect(screen.getByLabelText(/Capa indisponível para React na Prática/i)).toBeInTheDocument();
  });

  it("triggers search via suggestion chip", async () => {
    const fetchMock = mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getByRole("button", { name: "Clean Code" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("q=Clean+Code"),
        expect.any(Object)
      );
    });
  });

  it("filters books by year period and language", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");

    await user.selectOptions(screen.getByLabelText(/Filtrar por período/i), "classic");
    expect(screen.getByText("Dom Casmurro")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Clean Code" })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/Filtrar por período/i), "all");
    await user.selectOptions(screen.getByLabelText(/Filtrar por idioma/i), "eng");
    expect(screen.getByRole("heading", { name: "Clean Code" })).toBeInTheDocument();
    expect(screen.queryByText("React na Prática")).not.toBeInTheDocument();
  });

  it("sorts catalog books by newest", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.selectOptions(screen.getByLabelText(/Ordenar livros/i), "newest");

    const headings = screen.getAllByRole("heading", { level: 3 });
    expect(headings[0]).toHaveTextContent("React na Prática");
  });

  it("shows empty state when filters exclude all books and clears filters", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.selectOptions(screen.getByLabelText(/Filtrar por idioma/i), "fre");

    expect(screen.getByText("Nenhum livro encontrado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("Dom Casmurro")).toBeInTheDocument();
  });

  it("shows error state when search fails and retries successfully", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response("Erro", { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(MOCK_SEARCH_RESPONSE), { status: 200 }));

    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Tentar novamente/i }));

    expect(await screen.findByText("Dom Casmurro")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("opens detail modal, loads synopsis and subjects, and closes it", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    const detailButtons = screen.getAllByRole("button", { name: /Detalhes/i });
    await user.click(detailButtons[0]);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      await screen.findByText(/Clássico da literatura brasileira sobre memória e ciúme/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Realismo")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Fechar detalhes"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("shows error inside detail modal when work detail fetch fails", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation((input) => {
      const url = String(input);
      if (url.includes("/search.json")) {
        return Promise.resolve(new Response(JSON.stringify(MOCK_SEARCH_RESPONSE), { status: 200 }));
      }
      return Promise.resolve(new Response("Error", { status: 500 }));
    });

    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getAllByRole("button", { name: /Detalhes/i })[0]);

    expect(await screen.findByRole("alert")).toHaveTextContent(/500/);
  });

  it("saves book to Reading List, persists in localStorage, filters shelf and removes book", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    const select = screen.getByLabelText("Status de leitura para Dom Casmurro");
    await user.selectOptions(select, "lendo");

    expect(window.localStorage.getItem("estante-aberta:shelf")).toContain("Dom Casmurro");
    expect(screen.getByRole("tab", { name: String("Minha Estante (1)") })).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: String("Minha Estante (1)") }));
    expect(screen.getByText("Dom Casmurro")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Lido (0)" }));
    expect(screen.getByText(/Sua estante está vazia neste filtro/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Lendo (1)" }));
    await user.click(screen.getByLabelText(/Remover Dom Casmurro da estante/i));
    expect(screen.getByText(/Sua estante está vazia neste filtro/i)).toBeInTheDocument();
  });

  it("toggles light/dark theme and persists in localStorage", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getByLabelText(/Ativar tema escuro/i));
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem("estante-aberta:theme")).toBe('"dark"');
  });

  it("allows changing reading status directly from the detail modal", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getAllByRole("button", { name: /Detalhes/i })[0]);
    await screen.findByText(/Clássico da literatura brasileira/i);

    await user.click(screen.getByRole("button", { name: "Quero ler" }));
    expect(window.localStorage.getItem("estante-aberta:shelf")).toContain("quero-ler");
  });

  it("submits search form directly without waiting for debounce", async () => {
    const fetchMock = mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    const input = screen.getByLabelText(/Buscar livros/i);
    await user.clear(input);
    await user.type(input, "TypeScript");
    await user.click(screen.getByRole("button", { name: "Pesquisar" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("q=TypeScript"),
        expect.any(Object)
      );
    });
  });

  it("renders empty state when search input is cleared", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    const input = screen.getByLabelText(/Buscar livros/i);
    await user.clear(input);
    await user.click(screen.getByRole("button", { name: "Pesquisar" }));

    expect(await screen.findByText("Nenhum livro encontrado")).toBeInTheDocument();
  });

  it("closes modal when pressing Escape key", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getAllByRole("button", { name: /Detalhes/i })[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("displays multiple statuses correctly when saving two books", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.selectOptions(screen.getByLabelText("Status de leitura para Dom Casmurro"), "lido");
    await user.selectOptions(screen.getByLabelText("Status de leitura para Clean Code"), "quero-ler");

    expect(screen.getByRole("tab", { name: String("Minha Estante (2)") })).toBeInTheDocument();
  });

  it("returns to catalog when clicking Explorar catálogo on empty shelf", async () => {
    mockOpenLibrary();
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText("Dom Casmurro");
    await user.click(screen.getByRole("tab", { name: String("Minha Estante (0)") }));
    await user.click(screen.getByRole("button", { name: "Explorar catálogo" }));

    expect(screen.getByText("Dom Casmurro")).toBeInTheDocument();
  });
});
