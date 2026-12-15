import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1] / "workspace"))
from article_identity import norm_url, publication_key, merge_record

class Identity(unittest.TestCase):
    def test_functional_parameters(self):
        self.assertEqual(norm_url("https://Example.org/Case?mode=Full&id=2&utm_source=rss#x"),"https://example.org/Case?id=2&mode=Full")
        a="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0364600"
        b="https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0364541"
        self.assertNotEqual(publication_key(a),publication_key(b))
        self.assertEqual(publication_key(a),publication_key("https://doi.org/10.1371/journal.pone.0364600"))
        self.assertEqual(norm_url("https://journals.plos.org/plosone/article"),"")
    def test_conflict(self):
        old={"title":"Study A","title_es":"Estudio A","url":"https://example.org/view?id=1","date":"2025-08-15"}
        new={"title":"Study B","title_es":"Study B","url":old["url"],"date":"2026-12-14"}
        result=merge_record(old,new)
        self.assertEqual(result["title"],old["title"])
        self.assertEqual(result["title_es"],old["title_es"])
        self.assertEqual(result["date"],old["date"])
        self.assertEqual(result["title_conflicts"],[new])

if __name__=="__main__": unittest.main()
