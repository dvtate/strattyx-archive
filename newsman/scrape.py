
import newspaper # https://newspaper.readthedocs.io/en/latest/
import multiprocessing # multi-core env
import sys # sys.exit
import os # os.exit
import time # time.time

'''
# need to run once to download natural langauge toolkit
import nltk
nltk.download('punkt')
'''


# prevent unneeded scraping
cache = {}

# only useful to get raw text
def scrape_no_nlp(url):
    # preprocessed
    if type(url) is not str:
        return url

    try:
        article = newspaper.Article(url)
        article.download()
        article.parse()
        if not article.text:
            return None
        else:
            return {
                "text" : article.text,
                "date" : article.date,
                "url" : url,
            }

    except: # null on error
        return None

#
def scrape(url):

    # came from cache
    if type(url) is not str:
        return url

    # getting a weird error about cache that fucks up entire process
    #    current solution: kill parent process, causing forever.js to
    #    newsman. this is bad since it also resets cache and doesn't
    #    seem to work consistently
    try:
        try:
            article = newspaper.Article(url)
            article.download()
            article.parse()
            article.nlp()

            if not article.text:
                print("couldn't scrape text: ", url)
                return None

            return {
                "text" : article.text,
                "date" : article.publish_date.timestamp() if article.publish_date else None,
                "summary" : article.summary,
                "keywords" : ','.join(article.keywords),
                "url" : url,
                "title" : article.title,
                "ts" : time.time(),
            }

        except IOError as e:
            print("IOError:", e, vars(e))
            if str(e) == "[Errno 2] No such file or directory: '/tmp/.newspaper_scraper/article_resources'":
                os._exit(1)
            return None

    except Exception as e: # null on error
        print("Scrape Error!!", e, vars(e))
        if str(e) == "[Errno 2] No such file or directory: '/tmp/.newspaper_scraper/article_resources'":
            os._exit(1)
        return None

def scrape_urls(urls):

    # number of processes to use
    nprocs = multiprocessing.cpu_count() + 1 # + 1 bc wasted time downloading
    #if len(urls) > nprocs:
    #    nprocs *= 2;

    with multiprocessing.Pool(processes = nprocs) as pool:
        ret = pool.map(scrape, urls)
        return ret

    return tuple(map(scrape, urls))
