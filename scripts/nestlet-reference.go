// Prints the exported API of the published Go SDK as JSON, for scripts/nestlet-reference.ts.
// Usage: go run scripts/nestlet-reference.go <module directory>
package main

import (
	"encoding/json"
	"go/ast"
	"go/build"
	"go/doc"
	"go/format"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"regexp"
	"strings"
)

type item struct {
	Name    string `json:"name"`
	Decl    string `json:"decl"`
	Doc     string `json:"doc"`
	File    string `json:"file"`
	Line    int    `json:"line"`
	Funcs   []item `json:"funcs,omitempty"`
	Methods []item `json:"methods,omitempty"`
}

type loaded struct {
	fset *token.FileSet
	pkg  *doc.Package
	root string
}

// Doc links point into pkg.go.dev's layout, so keep their text only.
var docLink = regexp.MustCompile(`\[([^\]]*)\]\([#/][^)]*\)`)

func load(root, directory string) loaded {
	context := build.Default
	context.GOOS, context.GOARCH, context.CgoEnabled = "linux", "amd64", true
	found, err := context.ImportDir(filepath.Join(root, directory), 0)
	check(err)
	fset := token.NewFileSet()
	var files []*ast.File
	for _, name := range append(found.GoFiles, found.CgoFiles...) {
		file, err := parser.ParseFile(fset, filepath.Join(found.Dir, name), nil, parser.ParseComments)
		check(err)
		files = append(files, file)
	}
	pkg, err := doc.NewFromFiles(fset, files, "github.com/Luqueee/nestlet/sdks/go/"+directory)
	check(err)
	return loaded{fset, pkg, root}
}

func (l loaded) item(name string, node ast.Node, comment string) item {
	var text strings.Builder
	check(format.Node(&text, l.fset, node))
	position := l.fset.Position(node.Pos())
	file, err := filepath.Rel(l.root, position.Filename)
	check(err)
	markdown := docLink.ReplaceAllString(string(l.pkg.Markdown(comment)), "$1")
	return item{Name: name, Decl: text.String(), Doc: markdown, File: filepath.ToSlash(file), Line: position.Line}
}

func (l loaded) function(value *doc.Func) item {
	value.Decl.Doc, value.Decl.Body = nil, nil
	return l.item(value.Name, value.Decl, value.Doc)
}

func (l loaded) values(values []*doc.Value) []item {
	out := []item{}
	for _, value := range values {
		value.Decl.Doc = nil
		out = append(out, l.item(value.Names[0], value.Decl, value.Doc))
	}
	return out
}

func main() {
	root, err := filepath.Abs(os.Args[1])
	check(err)
	main := load(root, "src")
	// The package re-exports types from its own subpackages; document the originals under its names.
	targets := map[string]*doc.Type{}
	sources := map[string]loaded{}
	for _, name := range []string{"src/model", "src/plan"} {
		sub := load(root, name)
		for _, value := range sub.pkg.Types {
			key := sub.pkg.Name + "." + value.Name
			targets[key], sources[key] = value, sub
		}
	}
	types := []item{}
	constants := main.values(main.pkg.Consts)
	variables := main.values(main.pkg.Vars)
	functions := []item{}
	for _, value := range main.pkg.Funcs {
		functions = append(functions, main.function(value))
	}
	for _, value := range main.pkg.Types {
		constants = append(constants, main.values(value.Consts)...)
		variables = append(variables, main.values(value.Vars)...)
		spec := value.Decl.Specs[0].(*ast.TypeSpec)
		source, shown, comment := main, value, value.Doc
		if selector, ok := spec.Type.(*ast.SelectorExpr); ok && spec.Assign.IsValid() {
			key := selector.X.(*ast.Ident).Name + "." + selector.Sel.Name
			if target := targets[key]; target != nil {
				source, shown = sources[key], target
				if target.Doc != "" {
					comment = target.Doc
				}
				target.Decl.Specs[0].(*ast.TypeSpec).Name.Name = value.Name
			}
		}
		shown.Decl.Doc = nil
		entry := source.item(value.Name, shown.Decl, comment)
		for _, function := range value.Funcs {
			entry.Funcs = append(entry.Funcs, main.function(function))
		}
		for _, method := range shown.Methods {
			entry.Methods = append(entry.Methods, source.function(method))
		}
		types = append(types, entry)
	}
	check(json.NewEncoder(os.Stdout).Encode(map[string]any{
		"doc": docLink.ReplaceAllString(string(main.pkg.Markdown(main.pkg.Doc)), "$1"), "constants": constants, "variables": variables,
		"functions": functions, "types": types,
	}))
}

func check(err error) {
	if err != nil {
		panic(err)
	}
}
